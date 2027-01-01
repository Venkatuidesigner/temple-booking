import { Injectable, inject, signal } from '@angular/core';
import {
  PUBLIC_PARTS_OF_AREA,
  PublicPart,
  PublicSite,
  STAFF_LISTS,
  SignInResult,
  SignedInUser,
  StaffList,
  StopResult,
} from './api-models';
import { Auth } from './auth';
import type {
  Announcement,
  Area,
  Bi,
  Booking,
  BookingInput,
  Db,
  Festival,
  GateBooking,
  GateDay,
  Picture,
  Role,
  ServiceBooking,
  ServiceBookingInput,
  Settings,
  Slot,
  Temple,
  TempleService,
  User,
} from './models';
import { RuleError, isBuiltIn } from './rules';
import { Server } from './server';
import { TempleApi } from './temple-api';

/** Signing in reads all lists, so the page that opens right after it does not read them again. */
const JUST_LOADED = 1_000;
/** New entries of these lists are shown first. */
const NEWEST_FIRST: (keyof Db)[] = ['bookings', 'serviceBookings', 'announcements', 'users'];

/** Reads and changes the data through the server in webapi. Problems arrive as RuleError. */
@Injectable()
export class HttpTempleApi extends TempleApi {
  private server = inject(Server);
  private auth = inject(Auth);
  private state = signal<Db | null>(null);
  readonly db = this.state.asReadonly();
  readonly failed = signal(false);
  readonly isSample = false;

  /** The server's clock and the browser's at the same moment. */
  private clock = { server: 0, browser: 0 };
  /** Lists the signed-in person may read. */
  private readable: StaffList[] = [];
  /** Counts what was saved here, so an answer that was on its way meanwhile does not undo it. */
  private changes = 0;
  private loadedAt = 0;

  /** India time by the server's clock. A wrong clock on the phone does no harm. */
  now() {
    const passed = Date.now() - this.clock.browser;
    return new Date(this.clock.server + passed).toISOString().slice(0, 16);
  }

  // Loading

  async load() {
    this.failed.set(false);
    try {
      const [site, staff] = await Promise.all([this.readSite(), this.readStaff()]);
      this.state.set({
        ...site,
        users: [],
        roles: [],
        bookings: [],
        serviceBookings: [],
        audit: [],
        ...staff,
      });
      this.loadedAt = Date.now();
    } catch {
      this.failed.set(true);
    }
  }
  private async readSite() {
    const { now, ...site } = await this.server.get<PublicSite>('public/site');
    this.clock = { server: Date.parse(now + 'Z'), browser: Date.now() };
    return { ...site, festivals: byFirstDate(site.festivals) };
  }
  /** The lists of the person who was signed in before the page was opened again. */
  private async readStaff(): Promise<Partial<Db>> {
    if (!this.auth.token()) {
      this.auth.set(null);
      return {};
    }
    try {
      const me = await this.server.get<SignedInUser>('auth/me');
      this.auth.set(me.user);
      return await this.readListsOf(me);
    } catch (problem) {
      // The sign-in has ended. The public pages still work.
      if (problem instanceof RuleError && problem.code === 'signed_out') return {};
      throw problem;
    }
  }
  private async readListsOf({ user, role }: SignedInUser): Promise<Partial<Db>> {
    const names = Object.keys(STAFF_LISTS) as StaffList[];
    this.readable = names.filter((name) => role.areas.some((area) => isFor(name, area)));
    // Access reads the person's role from these two, also when they may not see the full lists.
    const own = { users: [user], roles: isBuiltIn(role.id) ? [] : [role] };
    return { ...own, ...(await this.readLists(this.readable)) };
  }
  private async readLists(names: StaffList[]): Promise<Partial<Db>> {
    const lists = await Promise.all(
      names.map((name) => this.server.get(STAFF_LISTS[name].address)),
    );
    const found: Partial<Db> = Object.fromEntries(names.map((name, index) => [name, lists[index]]));
    if (found.festivals) found.festivals = byFirstDate(found.festivals);
    return found;
  }

  async refreshPublic(parts: readonly PublicPart[]) {
    await this.readParts(parts);
  }
  async refresh(area: Area) {
    if (Date.now() - this.loadedAt < JUST_LOADED) return;
    const lists = this.readable.filter((name) => isFor(name, area));
    await this.readParts([...lists, ...(PUBLIC_PARTS_OF_AREA[area] ?? [])]);
  }
  /** Reads only these parts again. What did not change stays as it is on the screen. */
  private async readParts(parts: readonly (StaffList | PublicPart)[]) {
    const before = this.changes;
    const answers = await Promise.all(parts.map((part) => this.server.get(this.addressOf(part))));
    if (before !== this.changes) return;
    const fresh: Partial<Db> = Object.fromEntries(
      parts.map((part, index) => [part, answers[index]]),
    );
    if (fresh.festivals) fresh.festivals = byFirstDate(fresh.festivals);
    this.replaceParts(fresh);
  }
  /** Staff read their own longer list, with drafts and everything that is switched off. */
  private addressOf(part: StaffList | PublicPart) {
    const staffList = this.readable.find((name) => name === part);
    return staffList ? STAFF_LISTS[staffList].address : `public/${part}`;
  }
  /** Everything visitors see, after a change that touches more than one list. */
  private async readSiteAgain() {
    const before = this.changes;
    const fresh: Partial<Db> = await this.readSite();
    for (const name of this.readable) delete fresh[name]; // staff have the longer list
    if (before === this.changes) this.replaceParts(fresh);
  }

  async refreshPlaces(festivalId: string) {
    const before = this.changes;
    const address = this.readable.includes('slots')
      ? STAFF_LISTS.slots.address
      : `public/festivals/${encodeURIComponent(festivalId)}/slots`;
    try {
      const answer = await this.server.get<Slot[]>(address);
      if (before !== this.changes) return;
      const others = this.state()!.slots.filter((slot) => slot.festivalId !== festivalId);
      const fresh = answer.filter((slot) => slot.festivalId === festivalId);
      this.replaceParts({ slots: [...others, ...fresh] });
    } catch {
      // The counts shown stay a little old. The server checks the places again when someone books.
    }
  }

  // The devotee's own bookings

  async book(input: BookingInput) {
    return this.takePlaces(input.slotId, () => this.server.post<Booking>('bookings', input));
  }
  async find(ref: string, mobile: string) {
    const booking = await this.server.post<Booking>('bookings/find', lookup(ref, mobile));
    this.keep('bookings', booking, 'ref');
    return booking;
  }
  async changeMine(ref: string, mobile: string, slotId: string) {
    const input = { ...lookup(ref, mobile), slotId };
    await this.takePlaces(slotId, () => this.server.post<Booking>('bookings/change-time', input));
  }
  async cancelMine(ref: string, mobile: string) {
    this.keepBooking(await this.server.post<Booking>('bookings/cancel', lookup(ref, mobile)));
  }
  async sendCode(mobile: string) {
    await this.server.post('bookings/send-code', { mobile });
    return undefined; // it arrives by SMS
  }
  async findByMobile(mobile: string, code: string) {
    const bookings = await this.server.post<Booking[]>('bookings/find-by-code', { mobile, code });
    for (const booking of bookings) this.keep('bookings', booking, 'ref');
    return bookings;
  }
  async bookService(input: ServiceBookingInput) {
    const booking = await this.server.post<ServiceBooking>('service-bookings', input);
    const isNew = !this.state()!.serviceBookings.some((other) => other.ref === booking.ref);
    this.keep('serviceBookings', booking, 'ref');
    if (isNew) this.takeServicePlace(booking);
    return booking;
  }
  private takeServicePlace({ serviceId, date }: ServiceBooking) {
    const services = this.state()!.services.map((service) =>
      service.id === serviceId && service.left
        ? { ...service, left: { ...service.left, [date]: service.left[date] - 1 } }
        : service,
    );
    this.replaceParts({ services });
  }
  /** When the places have just gone, the counts are read again, so the next choice is a good one. */
  private async takePlaces(slotId: string, work: () => Promise<Booking>) {
    try {
      const booking = await work();
      this.keepBooking(booking);
      return booking;
    } catch (problem) {
      const slot = this.state()!.slots.find((slot) => slot.id === slotId);
      const isGone =
        problem instanceof RuleError && ['slot_full', 'slot_closed'].includes(problem.code);
      if (slot && isGone) void this.refreshPlaces(slot.festivalId);
      throw problem;
    }
  }

  // Staff: bookings

  async cancel(ref: string, reason: string) {
    this.keepBooking(await this.server.post<Booking>(bookingAddress(ref, 'cancel'), { reason }));
  }
  async decide(ref: string, approve: boolean) {
    this.keepBooking(await this.server.post<Booking>(bookingAddress(ref, 'decision'), { approve }));
  }
  async checkInAgain(ref: string, actual: number) {
    this.keepBooking(
      await this.server.post<Booking>(bookingAddress(ref, 'check-in-again'), { actual }),
    );
  }

  // Gate

  gateDay() {
    return this.server.get<GateDay>('gate/today');
  }
  searchGate(text: string) {
    return this.server.post<GateBooking[]>('gate/search', { text });
  }
  async checkIn(ref: string, actual: number) {
    await this.server.post(`gate/bookings/${encodeURIComponent(ref)}/check-in`, { actual });
  }
  async walkIns(slotId: string, count: number) {
    const address = `gate/slots/${encodeURIComponent(slotId)}/walk-ins`;
    this.keep('slots', await this.server.post<Slot>(address, { count }));
  }

  // Festivals and slots

  async saveFestival(festival: Festival) {
    const saved = await this.save('festivals', 'admin/festivals', festival);
    void this.refreshPlaces(saved.id); // a day that was taken out has no slots any more
  }
  async setDayOpen(festivalId: string, date: string, open: boolean) {
    this.keep(
      'festivals',
      await this.server.patch<Festival>(dayAddress(festivalId, date), { open }),
    );
  }
  async emergencyStop(festivalId: string, date: string, text: Bi) {
    const address = `${dayAddress(festivalId, date)}/emergency-stop`;
    const { festival, announcement } = await this.server.post<StopResult>(address, { text });
    this.keep('festivals', festival);
    this.keep('announcements', announcement);
  }
  async saveSlot(slot: Slot) {
    const { id, festivalId, date, start, end, capacity, walkInQuota } = slot;
    const input = { start, end, capacity, walkInQuota };
    const isNew = !this.has('slots', id);
    const saved = isNew
      ? await this.server.post<Slot>('admin/slots', { festivalId, date, ...input })
      : await this.server.put<Slot>(`admin/slots/${encodeURIComponent(id)}`, input);
    this.keep('slots', saved);
  }
  async setSlotOpen(slotId: string, open: boolean) {
    const address = `admin/slots/${encodeURIComponent(slotId)}/open`;
    this.keep('slots', await this.server.patch<Slot>(address, { open }));
  }

  // Pictures, announcements and services

  async savePicture(picture: Picture) {
    const src = await this.server.storeImage(picture.src);
    await this.save('pictures', 'admin/pictures', { ...picture, src });
  }
  async deletePicture(id: string) {
    await this.remove('pictures', `admin/pictures/${encodeURIComponent(id)}`, id);
  }
  async saveAnnouncement(notice: Announcement) {
    await this.save('announcements', 'admin/announcements', notice);
  }
  async saveService(service: TempleService) {
    await this.save('services', 'admin/services', service);
  }

  // Settings, users and roles

  async saveTemple(temple: Temple) {
    const saved = await this.server.put<Temple>('admin/temple', temple);
    this.changes++;
    this.replaceParts({ temple: saved });
  }
  async saveSettings(settings: Settings) {
    const saved = await this.server.put<Settings>('admin/settings', settings);
    this.changes++;
    this.replaceParts({ settings: saved });
    // Switching services on also brings their list. The change itself is saved already.
    void this.readSiteAgain().catch(() => undefined);
  }
  async saveUser(user: User, password?: string) {
    const photo = user.photo && (await this.server.storeImage(user.photo));
    const input = { ...user, photo, password: password || undefined };
    const saved = await this.save('users', 'admin/users', input);
    const isMe = saved.id === this.auth.user()?.id;
    if (isMe && password) await this.renewToken(saved.username, password);
  }
  async saveRole(role: Role) {
    await this.save('roles', 'admin/roles', role);
  }
  async deleteRole(id: string) {
    await this.remove('roles', `admin/roles/${encodeURIComponent(id)}`, id);
  }

  // Signing in

  async signIn(username: string, password: string) {
    const answer = await this.server.post<SignInResult>('auth/sign-in', { username, password });
    this.forgetStaff();
    this.auth.keepToken(answer.token);
    try {
      const staff = await this.readListsOf(answer);
      this.changes++;
      this.state.update((db) => ({ ...db!, ...staff }));
      this.loadedAt = Date.now();
    } catch (problem) {
      this.auth.set(null);
      this.forgetStaff();
      throw problem;
    }
    return answer.user;
  }
  async changePassword(current: string, next: string) {
    await this.server.post('auth/change-password', { current, next });
    await this.renewToken(this.auth.user()!.username, next);
  }
  /** The server ends older sign-ins when a password changes, so this browser gets a new token. */
  private async renewToken(username: string, password: string) {
    try {
      const { token } = await this.server.post<SignInResult>('auth/sign-in', {
        username,
        password,
      });
      this.auth.keepToken(token);
    } catch {
      // The password is changed. The next call finds the sign-in ended and opens the login page.
    }
  }
  forgetStaff() {
    const hadLists = this.readable.length > 0;
    this.readable = [];
    this.changes++;
    this.state.update((db) => {
      if (!db) return db;
      const festivals = db.festivals.filter((festival) => festival.status === 'published');
      const shown = new Set(festivals.map((festival) => festival.id));
      return {
        ...db,
        festivals,
        slots: db.slots.filter((slot) => shown.has(slot.festivalId)),
        announcements: db.announcements.filter((notice) => notice.active),
        users: [],
        roles: [],
        bookings: [],
        serviceBookings: [],
      };
    });
    if (hadLists) void this.readSiteAgain().catch(() => undefined);
  }

  // Keeping the answers

  /** Changes the parts that differ. Equal ones keep their place in memory, so open forms stay as typed. */
  private replaceParts(fresh: Partial<Db>) {
    const db = this.state();
    if (!db) return;
    const different = Object.entries(fresh).filter(
      ([name, value]) => JSON.stringify(value) !== JSON.stringify(db[name as keyof Db]),
    );
    if (different.length) this.state.set({ ...db, ...Object.fromEntries(different) });
  }
  private has(list: SavedList, id: string) {
    return this.state()![list].some((item) => item.id === id);
  }
  /** Puts the record as the server saved it into its list. */
  private keep<T extends object>(list: keyof Db, item: T, key = 'id' as keyof T) {
    this.changes++;
    this.state.update((db) => {
      const items = db![list] as unknown as T[];
      const isSame = (other: T) => other[key] === item[key];
      if (items.some(isSame))
        return { ...db!, [list]: items.map((other) => (isSame(other) ? item : other)) };
      return { ...db!, [list]: NEWEST_FIRST.includes(list) ? [item, ...items] : [...items, item] };
    });
  }
  private keepBooking(booking: Booking) {
    this.keep('bookings', booking, 'ref');
    void this.refreshPlaces(booking.festivalId);
  }
  /** Adds a record when its id is new here, and changes it otherwise. The server gives new ids. */
  private async save<T extends { id: string }>(list: SavedList, address: string, item: T) {
    const { id, ...input } = item;
    const saved = this.has(list, id)
      ? await this.server.put<T>(`${address}/${encodeURIComponent(id)}`, input)
      : await this.server.post<T>(address, input);
    this.keep(list, saved);
    return saved;
  }
  private async remove(list: SavedList, address: string, id: string) {
    await this.server.delete(address);
    this.changes++;
    this.state.update((db) => {
      const items = db![list] as { id: string }[];
      return { ...db!, [list]: items.filter((item) => item.id !== id) };
    });
  }
}

type SavedList =
  'festivals' | 'slots' | 'pictures' | 'announcements' | 'services' | 'users' | 'roles';

const isFor = (list: StaffList, area: Area) =>
  (STAFF_LISTS[list].areas as readonly Area[]).includes(area);
const byFirstDate = (festivals: Festival[]) =>
  [...festivals].sort((a, b) => (a.dates[0]?.date ?? '').localeCompare(b.dates[0]?.date ?? ''));
const lookup = (ref: string, mobile: string) => ({
  ref: ref.trim().toUpperCase(),
  mobile: mobile.trim(),
});
const bookingAddress = (ref: string, action: string) =>
  `admin/bookings/${encodeURIComponent(ref)}/${action}`;
const dayAddress = (festivalId: string, date: string) =>
  `admin/festivals/${encodeURIComponent(festivalId)}/dates/${date}`;
