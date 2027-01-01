import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { Auth } from './auth';
import type {
  Announcement,
  Bi,
  Booking,
  BookingInput,
  Db,
  Festival,
  Picture,
  Role,
  ServiceBookingInput,
  Settings,
  Slot,
  Temple,
  TempleService,
  User,
} from './models';
import * as rules from './rules';
import { TempleApi } from './temple-api';

const FILES = [
  'temple',
  'settings',
  'users',
  'festivals',
  'pictures',
  'slots',
  'bookings',
  'services',
  'announcements',
  'audit',
] as const;
const KEY = 'temple-demo-v3';
/** Kept the older sample festivals and dates. */
const OLD_KEY = 'temple-demo-v2';
/** Space kept free for bookings when a picture is stored. */
const SPARE = 300_000;
/** Demo sign-in only. The server keeps password hashes and never sends them to the browser. */
const LOGINS_KEY = 'temple-demo-logins';
const DEMO_PASSWORDS: Record<string, string> = {
  u1: 'Temple@101',
  u2: 'Temple@102',
  u3: 'Gate@103',
  u4: 'Gate@104',
};
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Reads public/data/*.json, applies the booking rules in memory, keeps changes in this browser. */
@Injectable()
export class DummyTempleApi extends TempleApi {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private state = signal<Db | null>(null);
  /** Passwords by user id, kept apart from the data the screens read. */
  private passwords = this.savedPasswords();
  readonly db = this.state.asReadonly();
  readonly failed = signal(false);
  readonly isSample = true;

  now() {
    return this.state()!.settings.demoNow!;
  }
  /** Everything is in this browser, so nothing can be out of date or has to be hidden. */
  async refreshPublic() {}
  async refresh() {}
  async refreshPlaces() {}
  forgetStaff() {}

  async load() {
    this.failed.set(false);
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const db = JSON.parse(saved) as Db;
        // Copies saved before pictures had their own page.
        db.pictures ??= await firstValueFrom(this.http.get<Picture[]>('data/pictures.json'));
        db.roles ??= []; // saved before custom roles
        // Until someone edits the temple details, the file is right.
        if (!db.templeEdited)
          db.temple = await firstValueFrom(this.http.get<Temple>('data/temple.json'));
        if (db.users.some((user) => user.username === undefined)) {
          const samples = await firstValueFrom(this.http.get<User[]>('data/users.json'));
          db.users = db.users.map((user) => ({
            ...user,
            username:
              user.username ?? samples.find((other) => other.id === user.id)?.username ?? '',
          }));
        }
        this.state.set(await this.withSampleSlots(db));
        return;
      }
    } catch {
      /* no saved copy: use the files */
    }
    await this.loadFiles();
    this.keepOldWork();
  }
  /** A copy saved halfway through a data update can hold sample festivals without any time slots. */
  private async withSampleSlots(db: Db): Promise<Db> {
    const onItsDates = (slot: Slot) =>
      db.festivals.some(
        (festival) =>
          festival.id === slot.festivalId && festival.dates.some((day) => day.date === slot.date),
      );
    const usable = db.slots.filter(onItsDates);
    const hasSlots = new Set(usable.map((slot) => slot.festivalId));
    if (db.festivals.every((festival) => hasSlots.has(festival.id))) return db;
    const samples = await firstValueFrom(this.http.get<Slot[]>('data/slots.json'));
    const added = samples.filter((slot) => !hasSlots.has(slot.festivalId) && onItsDates(slot));
    if (!added.length) return db;
    const slots = [...usable, ...added];
    const kept = db.bookings.filter((booking) => slots.some((slot) => slot.id === booking.slotId));
    const refs = new Set(kept.map((booking) => booking.ref));
    const bookings = await firstValueFrom(this.http.get<Booking[]>('data/bookings.json'));
    const missing = bookings.filter(
      (booking) => !refs.has(booking.ref) && added.some((slot) => slot.id === booking.slotId),
    );
    return { ...db, slots, bookings: [...kept, ...missing] };
  }
  /** New sample festivals arrive, but people, roles and pictures added earlier stay. */
  private keepOldWork() {
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? 'null') as Db | null;
      const db = this.state();
      if (!old || !db) return;
      const next: Db = {
        ...db,
        users: old.users.every((user) => user.username) ? old.users : db.users,
        roles: old.roles ?? [],
        pictures: old.pictures ?? db.pictures,
        temple: old.templeEdited ? { ...db.temple, ...old.temple } : db.temple,
        templeEdited: old.templeEdited,
      };
      // Pictures can be large, so the old copy goes first and returns if the new one does not fit.
      const oldText = localStorage.getItem(OLD_KEY)!;
      localStorage.removeItem(OLD_KEY);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        localStorage.setItem(OLD_KEY, oldText);
      }
      this.state.set(next);
    } catch {
      /* unreadable old copy: use the samples */
    }
  }
  private async loadFiles() {
    try {
      const parts = await firstValueFrom(
        forkJoin(
          Object.fromEntries(FILES.map((file) => [file, this.http.get(`data/${file}.json`)])),
        ),
      );
      this.state.set({ ...(parts as unknown as Db), serviceBookings: [], roles: [] });
    } catch {
      this.failed.set(true);
    }
  }

  private savedPasswords(): Record<string, string> {
    try {
      return { ...DEMO_PASSWORDS, ...JSON.parse(localStorage.getItem(LOGINS_KEY) ?? '{}') };
    } catch {
      return { ...DEMO_PASSWORDS };
    }
  }
  signIn(username: string, password: string) {
    return this.run((db) => {
      const name = username.trim().toLowerCase();
      const user = db.users.find((user) => user.username === name);
      // One message for both mistakes, so nobody can find out which usernames exist.
      if (!name || !user || !password || this.passwords[user.id] !== password)
        throw new rules.RuleError('sign_in');
      if (!user.active) throw new rules.RuleError('switched_off');
      return { db, result: user };
    });
  }

  /** Waits like a network would, then reads and writes in one step, so two requests can never both take the last place. */
  private async run<T>(
    change: (db: Db, now: string, who: string) => { db: Db; result: T },
  ): Promise<T> {
    await new Promise((done) => setTimeout(done, 350));
    const { db, result } = change(this.state()!, this.now(), this.auth.user()?.name ?? 'Devotee');
    this.state.set(db);
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* changes last until reload */
    }
    return result;
  }
  private do(change: (db: Db, now: string, who: string) => Db) {
    return this.run((db, now, who) => ({ db: change(db, now, who), result: undefined as void }));
  }
  private newRef(prefix: string) {
    const used = new Set(
      [...this.state()!.bookings, ...this.state()!.serviceBookings].map((booking) => booking.ref),
    );
    for (;;) {
      const ref =
        prefix +
        '-' +
        Array.from(
          crypto.getRandomValues(new Uint8Array(5)),
          (number) => LETTERS[number % LETTERS.length],
        ).join('');
      if (!used.has(ref)) return ref;
    }
  }
  private mine(db: Db, ref: string, mobile: string) {
    const booking = db.bookings.find(
      (booking) => booking.ref === ref.trim().toUpperCase() && booking.mobile === mobile.trim(),
    );
    if (!booking) throw new rules.RuleError('not_found');
    return booking;
  }

  book(input: BookingInput) {
    return this.run((db, now, who) => {
      const made = rules.createBooking(db, input, now, this.newRef('OAT'), who);
      return { db: made.db, result: made.booking };
    });
  }
  find(ref: string, mobile: string) {
    return this.run((db) => ({ db, result: this.mine(db, ref, mobile) }));
  }
  cancelMine(ref: string, mobile: string) {
    return this.do((db, now) =>
      rules.cancelBooking(
        db,
        this.mine(db, ref, mobile).ref,
        now,
        'Devotee',
        'Devotee request',
        false,
      ),
    );
  }
  changeMine(ref: string, mobile: string, slotId: string) {
    return this.do((db, now) =>
      rules.changeSlot(db, this.mine(db, ref, mobile).ref, slotId, now, 'Devotee'),
    );
  }
  /** Stand-in for the SMS. Expiry and a limit on tries belong to the server. */
  private sent = { mobile: '', code: '' };
  sendCode(mobile: string) {
    return this.run((db) => {
      if (!rules.MOBILE.test(mobile)) throw new rules.RuleError('bad_mobile');
      const [number] = crypto.getRandomValues(new Uint32Array(1));
      this.sent = { mobile, code: String(number % 1_000_000).padStart(6, '0') };
      return { db, result: this.sent.code };
    });
  }
  findByMobile(mobile: string, code: string) {
    return this.run((db) => {
      if (!code || mobile !== this.sent.mobile || code !== this.sent.code)
        throw new rules.RuleError('bad_code');
      this.sent = { mobile: '', code: '' };
      return { db, result: db.bookings.filter((booking) => booking.mobile === mobile) };
    });
  }
  bookService(input: ServiceBookingInput) {
    return this.run((db, now) => {
      const made = rules.bookService(db, input, now, this.newRef('SVC'));
      return { db: made.db, result: made.booking };
    });
  }

  cancel(ref: string, reason: string) {
    return this.do((db, now, who) => rules.cancelBooking(db, ref, now, who, reason, true));
  }
  decide(ref: string, approve: boolean) {
    return this.do((db, now, who) => rules.decideBooking(db, ref, approve, now, who));
  }
  gateDay() {
    return this.run((db, now) => ({ db, result: rules.gateDay(db, now) }));
  }
  searchGate(text: string) {
    return this.run((db, now) => ({ db, result: rules.searchGate(db, text, now) }));
  }
  checkIn(ref: string, actual: number) {
    return this.do((db, now, who) => rules.checkIn(db, ref, actual, now, who));
  }
  checkInAgain(ref: string, actual: number) {
    return this.do((db, now, who) => rules.checkIn(db, ref, actual, now, who, true));
  }
  walkIns(slotId: string, count: number) {
    return this.do((db, now, who) => rules.addWalkIns(db, slotId, count, now, who));
  }
  saveSlot(slot: Slot) {
    return this.do((db, now, who) => rules.saveSlot(db, slot, now, who));
  }
  setSlotOpen(id: string, open: boolean) {
    return this.do((db, now, who) => rules.setSlotOpen(db, id, open, now, who));
  }
  saveFestival(festival: Festival) {
    return this.do((db, now, who) => rules.saveFestival(db, festival, now, who));
  }
  setDayOpen(festivalId: string, date: string, open: boolean) {
    return this.do((db, now, who) => {
      const festival = db.festivals.find((festival) => festival.id === festivalId);
      if (!festival) throw new rules.RuleError('not_found');
      const dates = festival.dates.map((day) => (day.date === date ? { ...day, open } : day));
      return rules.saveFestival(db, { ...festival, dates }, now, who);
    });
  }
  savePicture(picture: Picture) {
    return this.do((db, now, who) => {
      const next = rules.savePicture(db, picture, now, who);
      this.checkSpace(next);
      return next;
    });
  }
  deletePicture(id: string) {
    return this.do((db, now, who) => rules.deletePicture(db, id, now, who));
  }
  /** Browser storage is small. A picture that does not fit is refused instead of vanishing on reload. */
  private checkSpace(db: Db) {
    const before = localStorage.getItem(KEY);
    try {
      localStorage.setItem(KEY, JSON.stringify(db) + ' '.repeat(SPARE));
    } catch {
      throw new rules.RuleError('storage_full');
    }
    if (before) localStorage.setItem(KEY, before);
    else localStorage.removeItem(KEY);
  }
  emergencyStop(id: string, date: string, text: Bi) {
    return this.do((db, now, who) => rules.emergencyStop(db, id, date, text, now, who));
  }

  private upsert<T extends { id: string }>(list: T[], item: T) {
    return list.some((other) => other.id === item.id)
      ? list.map((other) => (other.id === item.id ? item : other))
      : [item, ...list];
  }
  saveAnnouncement(notice: Announcement) {
    return this.do((db, now, who) => {
      if (!notice.text.ta.trim() || !notice.text.en.trim()) throw new rules.RuleError('required');
      const state = (other?: Announcement) => (other ? (other.active ? 'shown' : 'hidden') : '');
      const old = db.announcements.find((other) => other.id === notice.id);
      const announcements = this.upsert(db.announcements, notice);
      const title = notice.text.en;
      return rules.log(
        { ...db, announcements },
        now,
        who,
        'Announcement',
        title,
        state(old),
        state(notice),
      );
    });
  }
  saveService(service: TempleService) {
    return this.do((db, now, who) => {
      if (
        !Number.isInteger(service.capacity) ||
        service.capacity < 1 ||
        !(service.contribution >= 0)
      )
        throw new rules.RuleError('bad_capacity');
      const text = (other?: TempleService) =>
        other
          ? `${other.enabled ? 'offered' : 'off'}, ₹${other.contribution}, ${other.capacity} a day`
          : '';
      const old = db.services.find((other) => other.id === service.id);
      const services = db.services.map((other) => (other.id === service.id ? service : other));
      const name = service.name.en;
      return rules.log(
        { ...db, services },
        now,
        who,
        'Service changed',
        name,
        text(old),
        text(service),
      );
    });
  }
  saveTemple(temple: Temple) {
    return this.do((db, now, who) => rules.saveTemple(db, temple, now, who));
  }
  saveSettings(settings: Settings) {
    return this.do((db, now, who) => {
      const { maxPeople, retentionDays, cancelHours } = settings;
      const wholeNumbers = [maxPeople, retentionDays].every(
        (number) => Number.isInteger(number) && number >= 1,
      );
      if (!wholeNumbers || !(cancelHours >= 0)) throw new rules.RuleError('required');
      const text = (other: Settings) =>
        `max ${other.maxPeople}, cancel ${other.cancelHours} h, keep ${other.retentionDays} d, services ${other.servicesEnabled ? 'on' : 'off'}`;
      return rules.log(
        { ...db, settings },
        now,
        who,
        'Settings changed',
        'Booking rules',
        text(db.settings),
        text(settings),
      );
    });
  }
  changePassword(current: string, next: string) {
    return this.do((db, now, who) => {
      const id = this.auth.user()?.id;
      if (!id || this.passwords[id] !== current) throw new rules.RuleError('password_wrong');
      if (next.length < rules.PASSWORD_LENGTH) throw new rules.RuleError('bad_password');
      this.keepPassword(id, next);
      return rules.log(db, now, who, 'Password changed', who, '', '');
    });
  }
  saveUser(user: User, password = '') {
    return this.do((db, now, who) => {
      const old = db.users.find((other) => other.id === user.id);
      if (user.name.trim().length < 2) throw new rules.RuleError('bad_name');
      if (!rules.roleOf(db, user)) throw new rules.RuleError('required');
      if (!old || old.username !== user.username) rules.checkUsername(db, user);
      if ((password || !old) && password.length < rules.PASSWORD_LENGTH)
        throw new rules.RuleError('bad_password');
      const users = this.upsert(db.users, user);
      const access = `${user.role}, ${user.active ? 'active' : 'off'}`;
      const next = rules.log({ ...db, users }, now, who, 'User changed', user.name, '', access);
      if (user.photo) this.checkSpace(next);
      if (password) this.keepPassword(user.id, password);
      return next;
    });
  }
  private keepPassword(id: string, password: string) {
    this.passwords = { ...this.passwords, [id]: password };
    try {
      localStorage.setItem(LOGINS_KEY, JSON.stringify(this.passwords));
    } catch {
      /* lasts until reload */
    }
  }
  saveRole(role: Role) {
    return this.do((db, now, who) => rules.saveRole(db, role, now, who));
  }
  deleteRole(id: string) {
    return this.do((db, now, who) => rules.deleteRole(db, id, now, who));
  }
  override async reset() {
    this.passwords = { ...DEMO_PASSWORDS };
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(LOGINS_KEY);
    } catch {
      /* nothing saved */
    }
    await this.loadFiles();
  }
}
