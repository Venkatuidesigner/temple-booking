import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { Auth } from './auth';
import type {
  Announcement,
  Bi,
  BookingInput,
  Db,
  Festival,
  Picture,
  Role,
  Settings,
  Slot,
  TempleService,
  User,
} from './models';
import * as R from './rules';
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
const KEY = 'temple-demo-v2';
/** Space kept free for bookings when a picture is stored. */
const SPARE = 300_000;
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Reads public/data/*.json, applies the booking rules in memory, keeps changes in this browser. */
@Injectable()
export class DummyTempleApi extends TempleApi {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private state = signal<Db | null>(null);
  readonly db = this.state.asReadonly();
  readonly failed = signal(false);

  now() {
    return this.state()!.settings.demoNow;
  }

  async load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const db = JSON.parse(saved) as Db;
        // Copies saved before pictures had their own page.
        db.pictures ??= await firstValueFrom(this.http.get<Picture[]>('data/pictures.json'));
        db.roles ??= []; // saved before custom roles
        this.state.set(db);
        return;
      }
    } catch {
      /* no saved copy: use the files */
    }
    await this.loadFiles();
  }
  private async loadFiles() {
    try {
      const parts = await firstValueFrom(
        forkJoin(Object.fromEntries(FILES.map((f) => [f, this.http.get(`data/${f}.json`)]))),
      );
      this.state.set({ ...(parts as unknown as Db), serviceBookings: [], roles: [] });
    } catch {
      this.failed.set(true);
    }
  }

  /** Waits like a network would, then reads and writes in one step, so two requests can never both take the last place. */
  private async run<T>(
    change: (db: Db, now: string, who: string) => { db: Db; result: T },
  ): Promise<T> {
    await new Promise((r) => setTimeout(r, 350));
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
    return this.run((d, n, w) => ({ db: change(d, n, w), result: undefined as void }));
  }
  private newRef(prefix: string) {
    const used = new Set(
      [...this.state()!.bookings, ...this.state()!.serviceBookings].map((b) => b.ref),
    );
    for (;;) {
      const ref =
        prefix +
        '-' +
        Array.from(
          crypto.getRandomValues(new Uint8Array(5)),
          (n) => LETTERS[n % LETTERS.length],
        ).join('');
      if (!used.has(ref)) return ref;
    }
  }
  private mine(db: Db, ref: string, mobile: string) {
    const b = db.bookings.find(
      (x) => x.ref === ref.trim().toUpperCase() && x.mobile === mobile.trim(),
    );
    if (!b) throw new R.RuleError('not_found');
    return b;
  }

  book(input: BookingInput) {
    return this.run((d, n, w) => {
      const r = R.createBooking(d, input, n, this.newRef('OAT'), w);
      return { db: r.db, result: r.booking };
    });
  }
  find(ref: string, mobile: string) {
    return this.run((d) => ({ db: d, result: this.mine(d, ref, mobile) }));
  }
  cancelMine(ref: string, mobile: string) {
    return this.do((d, n) =>
      R.cancelBooking(d, this.mine(d, ref, mobile).ref, n, 'Devotee', 'Devotee request', false),
    );
  }
  bookService(input: {
    key: string;
    serviceId: string;
    date: string;
    name: string;
    mobile: string;
  }) {
    return this.run((d, n) => {
      const r = R.bookService(d, input, n, this.newRef('SVC'));
      return { db: r.db, result: r.booking };
    });
  }

  cancel(ref: string, reason: string) {
    return this.do((d, n, w) => R.cancelBooking(d, ref, n, w, reason, true));
  }
  decide(ref: string, approve: boolean) {
    return this.do((d, n, w) => R.decideBooking(d, ref, approve, n, w));
  }
  checkIn(ref: string, actual: number, allowRepeat = false) {
    return this.do((d, n, w) => R.checkIn(d, ref, actual, n, w, allowRepeat));
  }
  walkIns(slotId: string, count: number) {
    return this.do((d, n, w) => R.addWalkIns(d, slotId, count, n, w));
  }
  saveSlot(slot: Slot) {
    return this.do((d, n, w) => R.saveSlot(d, slot, n, w));
  }
  setSlotOpen(id: string, open: boolean) {
    return this.do((d, n, w) => R.setSlotOpen(d, id, open, n, w));
  }
  saveFestival(f: Festival) {
    return this.do((d, n, w) => R.saveFestival(d, f, n, w));
  }
  savePicture(picture: Picture) {
    return this.do((d, n, w) => {
      const next = R.savePicture(d, picture, n, w);
      this.checkSpace(next);
      return next;
    });
  }
  deletePicture(id: string) {
    return this.do((d, n, w) => R.deletePicture(d, id, n, w));
  }
  /** Browser storage is small. A picture that does not fit is refused instead of vanishing on reload. */
  private checkSpace(db: Db) {
    const before = localStorage.getItem(KEY);
    try {
      localStorage.setItem(KEY, JSON.stringify(db) + ' '.repeat(SPARE));
    } catch {
      throw new R.RuleError('storage_full');
    }
    if (before) localStorage.setItem(KEY, before);
    else localStorage.removeItem(KEY);
  }
  emergencyStop(id: string, date: string, text: Bi) {
    return this.do((d, n, w) => R.emergencyStop(d, id, date, text, n, w));
  }

  private upsert<T extends { id: string }>(list: T[], item: T) {
    return list.some((x) => x.id === item.id)
      ? list.map((x) => (x.id === item.id ? item : x))
      : [item, ...list];
  }
  private entry(
    at: string,
    who: string,
    action: string,
    target: string,
    before: string,
    after: string,
  ) {
    return { at, who, action, target, before, after };
  }
  saveAnnouncement(a: Announcement) {
    return this.do((d, n, w) => {
      if (!a.text.ta.trim() || !a.text.en.trim()) throw new R.RuleError('required');
      const old = d.announcements.find((x) => x.id === a.id);
      return {
        ...d,
        announcements: this.upsert(d.announcements, a),
        audit: [
          this.entry(
            n,
            w,
            'Announcement',
            a.text.en,
            old ? (old.active ? 'shown' : 'hidden') : '',
            a.active ? 'shown' : 'hidden',
          ),
          ...d.audit,
        ],
      };
    });
  }
  saveService(s: TempleService) {
    return this.do((d, n, w) => {
      if (!Number.isInteger(s.capacity) || s.capacity < 1 || !(s.contribution >= 0))
        throw new R.RuleError('bad_capacity');
      const text = (x?: TempleService) =>
        x ? `${x.enabled ? 'offered' : 'off'}, ₹${x.contribution}, ${x.capacity} a day` : '';
      return {
        ...d,
        services: d.services.map((x) => (x.id === s.id ? s : x)),
        audit: [
          this.entry(
            n,
            w,
            'Service changed',
            s.name.en,
            text(d.services.find((x) => x.id === s.id)),
            text(s),
          ),
          ...d.audit,
        ],
      };
    });
  }
  saveSettings(s: Settings) {
    return this.do((d, n, w) => {
      if (
        ![s.maxPeople, s.retentionDays].every((x) => Number.isInteger(x) && x >= 1) ||
        !(s.cancelHours >= 0)
      )
        throw new R.RuleError('required');
      const text = (x: Settings) =>
        `max ${x.maxPeople}, cancel ${x.cancelHours} h, keep ${x.retentionDays} d, services ${x.servicesEnabled ? 'on' : 'off'}`;
      return {
        ...d,
        settings: s,
        audit: [
          this.entry(n, w, 'Settings changed', 'Booking rules', text(d.settings), text(s)),
          ...d.audit,
        ],
      };
    });
  }
  saveUser(u: User) {
    return this.do((d, n, w) => {
      if (u.name.trim().length < 2) throw new R.RuleError('bad_name');
      if (!R.roleOf(d, u)) throw new R.RuleError('required');
      const next = {
        ...d,
        users: this.upsert(d.users, u),
        audit: [
          this.entry(n, w, 'User changed', u.name, '', `${u.role}, ${u.active ? 'active' : 'off'}`),
          ...d.audit,
        ],
      };
      if (u.photo) this.checkSpace(next);
      return next;
    });
  }
  saveRole(role: Role) {
    return this.do((d, n, w) => R.saveRole(d, role, n, w));
  }
  deleteRole(id: string) {
    return this.do((d, n, w) => R.deleteRole(d, id, n, w));
  }
  async reset() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing saved */
    }
    await this.loadFiles();
  }
}
