/**
 * Booking rules as pure functions: old data in, new data out, RuleError when a rule says no.
 * The server in webapi has the same rules and decides. These help the person, and run the sample data.
 */
import type {
  Booking,
  BookingInput,
  Db,
  Festival,
  GateBooking,
  GateDay,
  Picture,
  ServiceBooking,
  Slot,
  SlotState,
  Area,
  Role,
  Temple,
  User,
} from './models';

/** Every reason to say no. Each has a text in strings.ts that starts with e_. */
export const RULE_CODES = [
  'slot_full',
  'slot_closed',
  'duplicate_mobile',
  'bad_mobile',
  'bad_name',
  'bad_email',
  'bad_people',
  'not_found',
  'cancel_late',
  'not_active',
  'already_in',
  'not_approved',
  'walkin_full',
  'below_booked',
  'bad_capacity',
  'slot_overlap',
  'bad_time',
  'date_exists',
  'picture_used',
  'sign_in',
  'switched_off',
  'bad_username',
  'username_taken',
  'bad_password',
  'role_used',
  'role_name',
  'role_areas',
  'storage_full',
  'bad_code',
  'bad_phone',
  'bad_link',
  'same_slot',
  'password_match',
  'password_wrong',
  'required',
  // from the server only
  'signed_out',
  'not_allowed',
  'too_many',
  'too_long',
  'bad_image',
  'other_day',
  'sms_off',
  'server_error',
  // the connection
  'offline',
  'slow',
] as const;
export type RuleCode = (typeof RULE_CODES)[number];

export class RuleError extends Error {
  code: RuleCode;
  detail: string;
  constructor(code: RuleCode, detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export const MOBILE = /^[6-9]\d{9}$/;
const ACTIVE = ['pending', 'confirmed', 'checkedin'];
export const isActive = (booking: Booking) => ACTIVE.includes(booking.status);
const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

/** Local date-times are ISO strings without a zone (India time), so they compare as text. */
export const slotStart = (slot: Slot) => `${slot.date}T${slot.start}`;
export const slotEnd = (slot: Slot) => `${slot.date}T${slot.end}`;

export const bookedCount = (db: Db, slotId: string) =>
  db.slots.find((slot) => slot.id === slotId)?.booked ??
  sum(
    db.bookings
      .filter((booking) => booking.slotId === slotId && isActive(booking))
      .map((booking) => booking.people),
  );
export const placesLeft = (db: Db, slot: Slot) => slot.capacity - bookedCount(db, slot.id);

export function slotState(db: Db, slot: Slot, now: string): SlotState {
  const festival = db.festivals.find((festival) => festival.id === slot.festivalId);
  const day = festival?.dates.find((day) => day.date === slot.date);
  if (slotEnd(slot) <= now) return 'past';
  if (!festival || festival.status !== 'published' || !day?.open) return 'notopen';
  if (!slot.open || day.closesAt <= now) return 'closed';
  return placesLeft(db, slot) <= 0 ? 'full' : 'open';
}

/** Dates of a festival that people can still see when booking, also the full ones. */
export function bookingDates(db: Db, festivalId: string, now: string): string[] {
  const shown = db.slots.filter(
    (slot) =>
      slot.festivalId === festivalId &&
      ['open', 'full', 'closed'].includes(slotState(db, slot, now)),
  );
  return [...new Set(shown.map((slot) => slot.date))].sort();
}

export function cancelDeadline(db: Db, slot: Slot): string {
  const [date, time] = slotStart(slot).split('T');
  const ms = Date.parse(`${date}T${time}:00Z`) - db.settings.cancelHours * 36e5;
  return new Date(ms).toISOString().slice(0, 16);
}

/** Returns the data with one more line in the change log. */
export const log = (
  db: Db,
  at: string,
  who: string,
  action: string,
  target: string,
  before: unknown,
  after: unknown,
): Db => ({
  ...db,
  audit: [{ at, who, action, target, before: String(before), after: String(after) }, ...db.audit],
});
const patch = <T>(list: T[], test: (item: T) => boolean, change: Partial<T>) =>
  list.map((item) => (test(item) ? { ...item, ...change } : item));
const slotOf = (db: Db, id: string) => {
  const slot = db.slots.find((slot) => slot.id === id);
  if (!slot) throw new RuleError('not_found');
  return slot;
};
const bookingOf = (db: Db, ref: string) => {
  const booking = db.bookings.find((booking) => booking.ref === ref);
  if (!booking) throw new RuleError('not_found');
  return booking;
};
const label = (slot: Slot) => `${slot.date} ${slot.start}`;

export function checkPerson(name: string, mobile: string, email?: string) {
  if (name.trim().length < 2) throw new RuleError('bad_name');
  if (!MOBILE.test(mobile)) throw new RuleError('bad_mobile');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new RuleError('bad_email');
}

export function createBooking(
  db: Db,
  input: BookingInput,
  now: string,
  ref: string,
  who = 'Devotee',
): { db: Db; booking: Booking } {
  const same = db.bookings.find((booking) => booking.key === input.key);
  if (same) return { db, booking: same };
  const slot = slotOf(db, input.slotId);
  checkPerson(input.name, input.mobile, input.email);
  if (!Number.isInteger(input.people) || input.people < 1 || input.people > db.settings.maxPeople)
    throw new RuleError('bad_people');
  const state = slotState(db, slot, now);
  if (state !== 'open') throw new RuleError(state === 'full' ? 'slot_full' : 'slot_closed');
  if (
    db.bookings.some(
      (booking) =>
        booking.mobile === input.mobile &&
        booking.date === slot.date &&
        booking.festivalId === slot.festivalId &&
        isActive(booking),
    )
  )
    throw new RuleError('duplicate_mobile');
  const left = placesLeft(db, slot);
  if (input.people > left) throw new RuleError('slot_full', String(left));
  const needsApproval = db.festivals.find(
    (festival) => festival.id === slot.festivalId,
  )!.needsApproval;
  const booking: Booking = {
    ...input,
    name: input.name.trim(),
    ref,
    festivalId: slot.festivalId,
    date: slot.date,
    status: needsApproval ? 'pending' : 'confirmed',
    createdAt: now,
  };
  return {
    db: log(
      { ...db, bookings: [booking, ...db.bookings] },
      now,
      who,
      'Booking created',
      ref,
      '',
      `${booking.status}, ${booking.people}`,
    ),
    booking,
  };
}

export function cancelBooking(
  db: Db,
  ref: string,
  now: string,
  who: string,
  reason: string,
  byAdmin: boolean,
): Db {
  const booking = bookingOf(db, ref);
  if (booking.status !== 'pending' && booking.status !== 'confirmed')
    throw new RuleError('not_active');
  if (!byAdmin && now > cancelDeadline(db, slotOf(db, booking.slotId)))
    throw new RuleError('cancel_late');
  if (byAdmin && !reason.trim()) throw new RuleError('required');
  return log(
    {
      ...db,
      bookings: patch(db.bookings, (booking) => booking.ref === ref, {
        status: 'cancelled',
        reason,
      }),
    },
    now,
    who,
    'Booking cancelled',
    ref,
    booking.status,
    `cancelled: ${reason}`,
  );
}

/** Moves a booking to another time of the same festival. The booking number stays the same. */
export function changeSlot(db: Db, ref: string, slotId: string, now: string, who: string): Db {
  const booking = bookingOf(db, ref);
  const from = slotOf(db, booking.slotId);
  const to = slotOf(db, slotId);
  if (booking.status !== 'pending' && booking.status !== 'confirmed')
    throw new RuleError('not_active');
  if (now > cancelDeadline(db, from)) throw new RuleError('cancel_late');
  if (to.id === from.id) throw new RuleError('same_slot');
  if (to.festivalId !== booking.festivalId) throw new RuleError('not_found');
  const state = slotState(db, to, now);
  if (state !== 'open') throw new RuleError(state === 'full' ? 'slot_full' : 'slot_closed');
  const sameDay = (other: Booking) =>
    other.ref !== ref &&
    other.mobile === booking.mobile &&
    other.date === to.date &&
    other.festivalId === booking.festivalId;
  if (db.bookings.some((booking) => sameDay(booking) && isActive(booking)))
    throw new RuleError('duplicate_mobile');
  const left = placesLeft(db, to);
  if (booking.people > left) throw new RuleError('slot_full', String(left));
  const needsApproval = db.festivals.find(
    (festival) => festival.id === booking.festivalId,
  )!.needsApproval;
  const change: Partial<Booking> = {
    slotId: to.id,
    date: to.date,
    status: needsApproval ? 'pending' : 'confirmed',
  };
  return log(
    { ...db, bookings: patch(db.bookings, (booking) => booking.ref === ref, change) },
    now,
    who,
    'Booking time changed',
    ref,
    label(from),
    label(to),
  );
}

export function decideBooking(db: Db, ref: string, approve: boolean, now: string, who: string): Db {
  const booking = bookingOf(db, ref);
  if (booking.status !== 'pending') throw new RuleError('not_active');
  const status = approve ? 'confirmed' : 'rejected';
  return log(
    { ...db, bookings: patch(db.bookings, (booking) => booking.ref === ref, { status }) },
    now,
    who,
    approve ? 'Booking approved' : 'Booking rejected',
    ref,
    'pending',
    status,
  );
}

export function checkIn(
  db: Db,
  ref: string,
  actual: number,
  now: string,
  who: string,
  allowRepeat = false,
): Db {
  const booking = bookingOf(db, ref);
  if (booking.status === 'checkedin' && !allowRepeat)
    throw new RuleError('already_in', booking.checkedInAt);
  if (booking.status === 'pending') throw new RuleError('not_approved');
  if (booking.status !== 'confirmed' && booking.status !== 'checkedin')
    throw new RuleError('not_active');
  if (!Number.isInteger(actual) || actual < 1 || actual > booking.people)
    throw new RuleError('bad_people');
  return log(
    {
      ...db,
      bookings: patch(db.bookings, (booking) => booking.ref === ref, {
        status: 'checkedin',
        checkedInAt: now,
        actual,
      }),
    },
    now,
    who,
    booking.status === 'checkedin' ? 'Repeat check-in allowed' : 'Checked in',
    ref,
    booking.checkedInAt ?? '',
    `${now}, ${actual} of ${booking.people}`,
  );
}

// Gate

const ARRIVALS_SHOWN = 8;

function toGateBooking(db: Db, booking: Booking): GateBooking[] {
  const slot = db.slots.find((slot) => slot.id === booking.slotId);
  const festival = db.festivals.find((festival) => festival.id === booking.festivalId);
  if (!slot || !festival) return [];
  const { ref, name, festivalId, date, slotId, people, assist, status } = booking;
  const { checkedInAt, actual } = booking;
  return [
    {
      ...{ ref, name, festivalId, date, slotId, people, assist, status, checkedInAt, actual },
      mobileEnd: booking.mobile.slice(-4),
      festivalName: festival.name,
      start: slot.start,
      end: slot.end,
    },
  ];
}

/** Today's time slots with their counts, and the latest arrivals. */
export function gateDay(db: Db, now: string): GateDay {
  const date = now.slice(0, 10);
  const slots = db.slots
    .filter((slot) => slot.date === date)
    .sort((a, b) => a.start.localeCompare(b.start))
    .flatMap((slot) => {
      const festival = db.festivals.find((festival) => festival.id === slot.festivalId);
      if (festival?.status !== 'published') return [];
      const inSlot = db.bookings.filter(
        (booking) => booking.slotId === slot.id && isActive(booking),
      );
      return [
        {
          ...slot,
          festivalName: festival.name,
          booked: sum(inSlot.map((booking) => booking.people)),
          arrived: sum(inSlot.map((booking) => booking.actual ?? 0)),
        },
      ];
    });
  const arrivals = db.bookings
    .filter(
      (booking) => booking.status === 'checkedin' && booking.date === date && !!booking.checkedInAt,
    )
    .sort((a, b) => b.checkedInAt!.localeCompare(a.checkedInAt!))
    .slice(0, ARRIVALS_SHOWN)
    .flatMap((booking) => toGateBooking(db, booking));
  return { date, slots, arrivals };
}

/** Finds by mobile number or booking number, with or without "OAT-". Today's bookings come first. */
export function searchGate(db: Db, typed: string, now: string): GateBooking[] {
  const text = typed.trim().toUpperCase();
  const today = now.slice(0, 10);
  const ref = text.startsWith('OAT-') ? text : 'OAT-' + text;
  const isMobile = /^\d{10}$/.test(text);
  return db.bookings
    .filter((booking) => (isMobile ? booking.mobile === text : booking.ref === ref))
    .sort((a, b) => Number(b.date === today) - Number(a.date === today))
    .flatMap((booking) => toGateBooking(db, booking));
}

export function addWalkIns(db: Db, slotId: string, count: number, now: string, who: string): Db {
  const slot = slotOf(db, slotId);
  const next = slot.walkIns + count;
  if (next > slot.walkInQuota)
    throw new RuleError('walkin_full', String(slot.walkInQuota - slot.walkIns));
  if (next < 0 || !count) throw new RuleError('bad_people');
  return log(
    { ...db, slots: patch(db.slots, (slot) => slot.id === slotId, { walkIns: next }) },
    now,
    who,
    'Walk-ins recorded',
    label(slot),
    slot.walkIns,
    next,
  );
}

export function saveSlot(db: Db, slot: Slot, now: string, who: string): Db {
  const old = db.slots.find((other) => other.id === slot.id);
  if (slot.end <= slot.start) throw new RuleError('bad_time');
  if (
    !Number.isInteger(slot.capacity) ||
    slot.capacity < 1 ||
    !Number.isInteger(slot.walkInQuota) ||
    slot.walkInQuota < slot.walkIns
  )
    throw new RuleError('bad_capacity');
  const booked = bookedCount(db, slot.id);
  if (slot.capacity < booked) throw new RuleError('below_booked', String(booked));
  if (
    db.slots.some(
      (other) =>
        other.id !== slot.id &&
        other.festivalId === slot.festivalId &&
        other.date === slot.date &&
        other.start < slot.end &&
        slot.start < other.end,
    )
  )
    throw new RuleError('slot_overlap');
  const text = (slot: Slot) =>
    `${slot.start}-${slot.end}, capacity ${slot.capacity}, walk-in ${slot.walkInQuota}`;
  return log(
    {
      ...db,
      slots: old ? patch(db.slots, (other) => other.id === slot.id, slot) : [...db.slots, slot],
    },
    now,
    who,
    old ? 'Slot changed' : 'Slot created',
    label(slot),
    old ? text(old) : '',
    text(slot),
  );
}

export function setSlotOpen(db: Db, slotId: string, open: boolean, now: string, who: string): Db {
  const slot = slotOf(db, slotId);
  return log(
    { ...db, slots: patch(db.slots, (slot) => slot.id === slotId, { open }) },
    now,
    who,
    open ? 'Slot reopened' : 'Slot closed',
    label(slot),
    slot.open ? 'open' : 'closed',
    open ? 'open' : 'closed',
  );
}

export function saveFestival(db: Db, festival: Festival, now: string, who: string): Db {
  if (!festival.name.ta.trim() || !festival.name.en.trim() || !festival.dates.length)
    throw new RuleError('required');
  if (new Set(festival.dates.map((day) => day.date)).size !== festival.dates.length)
    throw new RuleError('date_exists');
  const old = db.festivals.find((other) => other.id === festival.id);
  const lost = old?.dates.find(
    (day) =>
      !festival.dates.some((other) => other.date === day.date) &&
      db.bookings.some(
        (booking) =>
          booking.festivalId === festival.id && booking.date === day.date && isActive(booking),
      ),
  );
  if (lost) throw new RuleError('below_booked', lost.date);
  const dates = [...festival.dates].sort((a, b) => a.date.localeCompare(b.date));
  const next = { ...festival, dates };
  const text = (festival: Festival) =>
    `${festival.status}, ${festival.dates.map((day) => day.date + (day.open ? ' open' : ' closed')).join('; ')}`;
  return log(
    {
      ...db,
      festivals: old
        ? patch(db.festivals, (other) => other.id === festival.id, next)
        : [...db.festivals, next],
      slots: db.slots.filter(
        (slot) => slot.festivalId !== festival.id || dates.some((day) => day.date === slot.date),
      ),
    },
    now,
    who,
    old ? 'Festival changed' : 'Festival created',
    festival.name.en,
    old ? text(old) : '',
    text(next),
  );
}

export function saveTemple(db: Db, temple: Temple, now: string, who: string): Db {
  const filled = (text: { ta: string; en: string }) => !!text.ta.trim() && !!text.en.trim();
  const { name, place, address, deity, history, hours } = temple;
  if (![name, place, address, deity, history, ...hours.map((row) => row.label)].every(filled))
    throw new RuleError('required');
  if (!hours.length || hours.some((row) => !row.from || !row.to)) throw new RuleError('required');
  if (hours.some((row) => row.to <= row.from)) throw new RuleError('bad_time');
  const phone = temple.phone.trim();
  // Temple offices often have a landline, so this is looser than the mobile check.
  if (!/^\+?[\d\s-]+$/.test(phone) || !/^\d{8,13}$/.test(phone.replace(/\D/g, '')))
    throw new RuleError('bad_phone');
  const mapUrl = temple.mapUrl.trim();
  if (!/^https:\/\/\S+\.\S+/.test(mapUrl)) throw new RuleError('bad_link');
  const saved = {
    ...temple,
    phone,
    mapUrl,
    hours: [...hours].sort((a, b) => a.from.localeCompare(b.from)),
  };
  return log(
    { ...db, temple: saved, templeEdited: true },
    now,
    who,
    'Temple details changed',
    name.en,
    db.temple.phone,
    phone,
  );
}

export function savePicture(db: Db, picture: Picture, now: string, who: string): Db {
  const { name, src } = picture;
  if (!src || !name.ta.trim() || !name.en.trim()) throw new RuleError('required');
  const old = db.pictures.find((other) => other.id === picture.id);
  return log(
    {
      ...db,
      pictures: old
        ? patch(db.pictures, (other) => other.id === picture.id, picture)
        : [...db.pictures, picture],
    },
    now,
    who,
    old ? 'Picture changed' : 'Picture added',
    name.en,
    old?.name.en ?? '',
    name.en,
  );
}

/** A picture that a festival still shows cannot be removed. */
export function deletePicture(db: Db, id: string, now: string, who: string): Db {
  const old = db.pictures.find((picture) => picture.id === id);
  if (!old) throw new RuleError('not_found');
  if (db.festivals.some((festival) => festival.art === id)) throw new RuleError('picture_used');
  return log(
    { ...db, pictures: db.pictures.filter((picture) => picture.id !== id) },
    now,
    who,
    'Picture removed',
    old.name.en,
    old.name.en,
    '',
  );
}

/** Stops all booking for one festival date and tells the public. Existing bookings are kept. */
export function emergencyStop(
  db: Db,
  festivalId: string,
  date: string,
  message: { ta: string; en: string },
  now: string,
  who: string,
): Db {
  const festival = db.festivals.find((festival) => festival.id === festivalId);
  if (!festival?.dates.some((day) => day.date === date)) throw new RuleError('not_found');
  if (!message.ta.trim() || !message.en.trim()) throw new RuleError('required');
  const festivals = patch(db.festivals, (festival) => festival.id === festivalId, {
    dates: patch(festival.dates, (day) => day.date === date, { open: false }),
  });
  const notice = {
    id: 'n' + now + db.announcements.length,
    date: now.slice(0, 10),
    active: true,
    urgent: true,
    text: message,
  };
  return log(
    { ...db, festivals, announcements: [notice, ...db.announcements] },
    now,
    who,
    'Emergency stop',
    `${festival.name.en} ${date}`,
    'open',
    'closed',
  );
}

export const serviceLeft = (db: Db, id: string, date: string) =>
  db.services.find((service) => service.id === id)?.left?.[date] ??
  (db.services.find((service) => service.id === id)?.capacity ?? 0) -
    db.serviceBookings.filter(
      (booking) =>
        booking.serviceId === id && booking.date === date && booking.status === 'confirmed',
    ).length;

export function bookService(
  db: Db,
  input: { key: string; serviceId: string; date: string; name: string; mobile: string },
  now: string,
  ref: string,
): { db: Db; booking: ServiceBooking } {
  const same = db.serviceBookings.find((booking) => booking.key === input.key);
  if (same) return { db, booking: same };
  const service = db.services.find((service) => service.id === input.serviceId);
  if (
    !db.settings.servicesEnabled ||
    !service?.enabled ||
    !service.dates.includes(input.date) ||
    input.date < now.slice(0, 10)
  )
    throw new RuleError('slot_closed');
  checkPerson(input.name, input.mobile);
  if (
    db.serviceBookings.some(
      (booking) =>
        booking.serviceId === service.id &&
        booking.date === input.date &&
        booking.mobile === input.mobile &&
        booking.status === 'confirmed',
    )
  )
    throw new RuleError('duplicate_mobile');
  if (serviceLeft(db, service.id, input.date) <= 0) throw new RuleError('slot_full', '0');
  const booking: ServiceBooking = { ...input, ref, createdAt: now, status: 'confirmed' };
  return {
    db: log(
      { ...db, serviceBookings: [booking, ...db.serviceBookings] },
      now,
      'Devotee',
      'Service booked',
      ref,
      '',
      service.name.en,
    ),
    booking,
  };
}

// Sign-in

export const PASSWORD_LENGTH = 8;

/** Small letters, numbers, dot, dash or underscore, and nobody else has it. */
export function checkUsername(db: Db, user: Pick<User, 'id' | 'username'>) {
  if (!/^[a-z0-9._-]{3,30}$/.test(user.username)) throw new RuleError('bad_username');
  if (db.users.some((other) => other.id !== user.id && other.username === user.username))
    throw new RuleError('username_taken');
}

// Roles

/** Every area a custom role can be given. Managing roles stays with the super administrator. */
export const CHOOSABLE_AREAS: readonly Area[] = [
  'dashboard',
  'festivals',
  'pictures',
  'slots',
  'bookings',
  'reports',
  'services',
  'notices',
  'settings',
  'users',
  'gate',
];
const BUILT_IN: readonly Role[] = [
  {
    id: 'super',
    name: { en: 'Super administrator', ta: 'தலைமை நிர்வாகி' },
    areas: [...CHOOSABLE_AREAS, 'roles'],
  },
  {
    id: 'admin',
    name: { en: 'Temple administrator', ta: 'கோயில் நிர்வாகி' },
    areas: [...CHOOSABLE_AREAS],
  },
  { id: 'staff', name: { en: 'Gate staff', ta: 'நுழைவாயில் பணியாளர்' }, areas: ['gate'] },
];

export const isBuiltIn = (id: string) => BUILT_IN.some((role) => role.id === id);
export const allRoles = (db: Db): Role[] => [...BUILT_IN, ...db.roles];
export const roleOf = (db: Db, user: Pick<User, 'role'>) =>
  allRoles(db).find((role) => role.id === user.role);

/**
 * The super administrator manages everyone. Others manage only roles that open less than their own,
 * so nobody can hand out access they do not have.
 */
export function canManage(mine: Role | undefined, other: Role | undefined): boolean {
  if (!mine) return false;
  if (mine.id === 'super') return true;
  return (
    !!other &&
    mine.areas.includes('users') &&
    other.areas.length < mine.areas.length &&
    other.areas.every((area) => mine.areas.includes(area))
  );
}

export function saveRole(db: Db, role: Role, now: string, who: string): Db {
  const name = { ta: role.name.ta.trim(), en: role.name.en.trim() };
  if (isBuiltIn(role.id)) throw new RuleError('not_found');
  if (!name.ta || !name.en) throw new RuleError('required');
  const areas = CHOOSABLE_AREAS.filter((area) => role.areas.includes(area));
  if (!areas.length) throw new RuleError('role_areas');
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const others = allRoles(db).filter((other) => other.id !== role.id);
  if (others.some((role) => same(role.name.en, name.en) || same(role.name.ta, name.ta)))
    throw new RuleError('role_name');
  const old = db.roles.find((other) => other.id === role.id);
  const saved = { id: role.id, name, areas };
  return log(
    {
      ...db,
      roles: old ? patch(db.roles, (other) => other.id === role.id, saved) : [...db.roles, saved],
    },
    now,
    who,
    old ? 'Role changed' : 'Role added',
    name.en,
    old?.areas.join(', ') ?? '',
    areas.join(', '),
  );
}

/** A role that someone still has cannot be removed. */
export function deleteRole(db: Db, id: string, now: string, who: string): Db {
  const old = db.roles.find((role) => role.id === id);
  if (!old) throw new RuleError('not_found');
  if (db.users.some((user) => user.role === id)) throw new RuleError('role_used');
  const roles = db.roles.filter((role) => role.id !== id);
  return log({ ...db, roles }, now, who, 'Role removed', old.name.en, old.name.en, '');
}
