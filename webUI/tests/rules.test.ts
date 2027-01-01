import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/app/core/rules.ts';
import type { Db, Role } from '../src/app/core/models.ts';

const j = (n: string) =>
  JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
const load = (): Db => ({
  temple: j('temple'),
  settings: j('settings'),
  users: j('users'),
  roles: [],
  festivals: j('festivals'),
  pictures: j('pictures'),
  slots: j('slots'),
  bookings: j('bookings'),
  services: j('services'),
  serviceBookings: [],
  announcements: j('announcements'),
  audit: j('audit'),
});
const NOW = '2026-12-18T06:40',
  FREE = 'vaikunta-2026-12-22-14',
  FULL = 'vaikunta-2026-12-20-06';
const input = (o = {}) => ({
  key: 'k1',
  slotId: FREE,
  name: 'Test Person',
  mobile: '9876543210',
  people: 2,
  assist: false,
  ...o,
});
const code = (c: string) => (e: unknown) => e instanceof R.RuleError && e.code === c;
const slot = (db: Db, id: string) => db.slots.find((s) => s.id === id)!;

test('dummy data never exceeds capacity', () => {
  const db = load();
  for (const s of db.slots) assert.ok(R.placesLeft(db, s) >= 0, s.id);
});
test('dummy data has one active booking per mobile and date', () => {
  const k = load()
    .bookings.filter(R.isActive)
    .map((b) => b.mobile + b.date);
  assert.equal(new Set(k).size, k.length);
});
test('successful booking takes places and is logged', () => {
  const db = load(),
    before = R.placesLeft(db, slot(db, FREE)),
    r = R.createBooking(db, input(), NOW, 'A');
  assert.equal(R.placesLeft(r.db, slot(db, FREE)), before - 2);
  assert.equal(r.booking.status, 'confirmed');
  assert.equal(r.db.audit[0].action, 'Booking created');
});
test('invalid mobile, name, email and people are refused', () => {
  const db = load();
  for (const m of ['12345', '1234567890', '98765 43210', ''])
    assert.throws(() => R.createBooking(db, input({ mobile: m }), NOW, 'A'), code('bad_mobile'));
  assert.throws(() => R.createBooking(db, input({ name: ' ' }), NOW, 'A'), code('bad_name'));
  assert.throws(() => R.createBooking(db, input({ email: 'x@' }), NOW, 'A'), code('bad_email'));
  for (const p of [0, 7, 1.5, NaN])
    assert.throws(() => R.createBooking(db, input({ people: p }), NOW, 'A'), code('bad_people'));
});
test('full slot is refused', () => {
  assert.throws(
    () => R.createBooking(load(), input({ slotId: FULL }), NOW, 'A'),
    code('slot_full'),
  );
});
test('1,000 requests for 200 places fill it exactly', () => {
  let db = load();
  db = { ...db, bookings: db.bookings.filter((b) => b.slotId !== FREE) };
  let ok = 0;
  for (let i = 0; i < 1000; i++)
    try {
      db = R.createBooking(
        db,
        input({ key: 'r' + i, mobile: String(7000000000 + i), people: 1 + (i % 3) }),
        NOW,
        'R' + i,
      ).db;
      ok++;
    } catch (e) {
      assert.ok(code('slot_full')(e));
    }
  assert.equal(R.bookedCount(db, FREE), 200);
  assert.ok(ok < 1000);
});
test('same request key returns the first booking', () => {
  const a = R.createBooking(load(), input(), NOW, 'A'),
    b = R.createBooking(a.db, input(), NOW, 'B');
  assert.equal(b.booking.ref, 'A');
  assert.equal(b.db, a.db);
});
test('one active booking per mobile and date; allowed again after cancelling', () => {
  const a = R.createBooking(load(), input(), NOW, 'A');
  assert.throws(
    () => R.createBooking(a.db, input({ key: 'k2' }), NOW, 'B'),
    code('duplicate_mobile'),
  );
  const c = R.cancelBooking(a.db, 'A', NOW, 'Devotee', '', false);
  assert.equal(R.createBooking(c, input({ key: 'k2' }), NOW, 'B').booking.ref, 'B');
});
test('booking after the closing time or in a closed slot is refused', () => {
  assert.throws(
    () => R.createBooking(load(), input(), '2026-12-21T18:00', 'A'),
    code('slot_closed'),
  );
  assert.throws(
    () => R.createBooking(R.setSlotOpen(load(), FREE, false, NOW, 'x'), input(), NOW, 'A'),
    code('slot_closed'),
  );
});
test('cancelling returns places, once, and only before the cut-off', () => {
  const db = load(),
    a = R.createBooking(db, input(), NOW, 'A'),
    c = R.cancelBooking(a.db, 'A', NOW, 'Devotee', '', false);
  assert.equal(R.placesLeft(c, slot(c, FREE)), R.placesLeft(db, slot(db, FREE)));
  assert.throws(() => R.cancelBooking(c, 'A', NOW, 'Devotee', '', false), code('not_active'));
  assert.equal(R.cancelDeadline(db, slot(db, FREE)), '2026-12-22T02:00');
  assert.throws(
    () => R.cancelBooking(a.db, 'A', '2026-12-22T02:01', 'Devotee', '', false),
    code('cancel_late'),
  );
});
test('second check-in is refused unless authorised', () => {
  const a = R.checkIn(load(), 'OAT-GATE2', 1, NOW, 'Selvi');
  assert.throws(() => R.checkIn(a, 'OAT-GATE2', 1, NOW, 'Selvi'), code('already_in'));
  assert.equal(
    R.checkIn(a, 'OAT-GATE2', 1, NOW, 'Admin', true).audit[0].action,
    'Repeat check-in allowed',
  );
});
test('walk-in quota holds', () => {
  const id = 'margazhi-2026-12-18-06';
  assert.equal(slot(R.addWalkIns(load(), id, 14, NOW, 'x'), id).walkIns, 20);
  assert.throws(() => R.addWalkIns(load(), id, 15, NOW, 'x'), code('walkin_full'));
});
test('capacity cannot go below what is booked, slots cannot overlap', () => {
  const db = load(),
    s = slot(db, FULL);
  assert.throws(() => R.saveSlot(db, { ...s, capacity: 199 }, NOW, 'x'), code('below_booked'));
  assert.throws(
    () => R.saveSlot(db, { ...s, id: 'new', start: '07:00', end: '09:00' }, NOW, 'x'),
    code('slot_overlap'),
  );
});
test('approval festivals hold places while pending; rejection returns them', () => {
  const db = load(),
    id = 'lamp-2027-01-29-16',
    a = R.createBooking(db, input({ slotId: id }), NOW, 'A');
  assert.equal(a.booking.status, 'pending');
  assert.throws(() => R.checkIn(a.db, 'A', 1, NOW, 'x'), code('not_approved'));
  assert.equal(
    R.placesLeft(R.decideBooking(a.db, 'A', false, NOW, 'x'), slot(db, id)),
    R.placesLeft(db, slot(db, id)),
  );
});
test('emergency stop closes the date and publishes a notice', () => {
  const db = R.emergencyStop(load(), 'vaikunta', '2026-12-22', { ta: 'அ', en: 'a' }, NOW, 'x');
  assert.equal(R.slotState(db, slot(db, FREE), NOW), 'notopen');
  assert.ok(db.announcements[0].urgent);
});
test('service capacity holds', () => {
  let db = load();
  for (let i = 0; i < 5; i++)
    db = R.bookService(
      db,
      {
        key: 's' + i,
        serviceId: 'thirumanjanam',
        date: '2026-12-20',
        name: 'Test',
        mobile: String(7000000000 + i),
      },
      NOW,
      'S' + i,
    ).db;
  assert.throws(
    () =>
      R.bookService(
        db,
        {
          key: 'z',
          serviceId: 'thirumanjanam',
          date: '2026-12-20',
          name: 'Test',
          mobile: '7999999999',
        },
        NOW,
        'Z',
      ),
    code('slot_full'),
  );
});

test('a picture needs a file and both names', () => {
  const picture = { id: 'p1', name: { ta: 'படம்', en: 'Photo' }, src: 'x.jpg', credit: '' };
  const db = R.savePicture(load(), picture, NOW, 'T');
  assert.equal(db.pictures.at(-1)!.id, 'p1');
  assert.equal(db.audit[0].action, 'Picture added');
  assert.equal(R.savePicture(db, picture, NOW, 'T').pictures.length, db.pictures.length);
  assert.throws(() => R.savePicture(db, { ...picture, src: '' }, NOW, 'T'), code('required'));
  assert.throws(
    () => R.savePicture(db, { ...picture, name: { ta: ' ', en: 'Photo' } }, NOW, 'T'),
    code('required'),
  );
  assert.ok(!R.deletePicture(db, 'p1', NOW, 'T').pictures.some((x) => x.id === 'p1'));
});
test('a picture used by a festival cannot be removed', () => {
  const db = load();
  for (const f of db.festivals)
    assert.ok(
      db.pictures.some((x) => x.id === f.art),
      f.id,
    );
  assert.throws(() => R.deletePicture(db, db.festivals[0].art, NOW, 'T'), code('picture_used'));
});

test('custom roles: checked when saved, kept while someone has them', () => {
  const role: Role = { id: 'r1', name: { en: 'Clerk', ta: 'எழுத்தர்' }, areas: ['bookings', 'gate'] };
  const save = (o: Partial<Role> = {}) => R.saveRole(load(), { ...role, ...o }, NOW, 'Test');
  const code = (c: string) => (e: unknown) => (e as R.RuleError).code === c;
  assert.throws(() => save({ name: { en: ' ', ta: 'x' } }), code('required'));
  assert.throws(() => save({ areas: [] }), code('role_areas'));
  assert.throws(() => save({ areas: ['roles'] }), code('role_areas'));
  assert.throws(() => save({ id: 'admin' }), code('not_found'));
  assert.throws(() => save({ name: { en: 'gate STAFF', ta: 'x' } }), code('role_name'));
  const db = save();
  assert.deepEqual(R.roleOf(db, { role: 'r1' })?.areas, ['bookings', 'gate']);
  const used = {
    ...db,
    users: [{ id: 'x', name: 'A B', username: 'ab', role: 'r1', active: true }],
  };
  assert.throws(() => R.deleteRole(used, 'r1', NOW, 'Test'), code('role_used'));
  assert.equal(R.deleteRole(db, 'r1', NOW, 'Test').roles.length, 0);
});

test('people can only manage roles that open less than their own', () => {
  const [top, admin, staff] = R.allRoles(load());
  const helper: Role = { id: 'h', name: staff.name, areas: ['bookings', 'users'] };
  assert.ok(R.canManage(top, admin));
  assert.ok(R.canManage(admin, staff));
  assert.ok(!R.canManage(admin, admin));
  assert.ok(!R.canManage(admin, top));
  assert.ok(!R.canManage(staff, staff));
  assert.ok(!R.canManage(helper, staff)); // the helper cannot open the gate
});

test('usernames: plain letters, and one person each', () => {
  const db = load();
  const check =
    (username: string, id = 'new') =>
    () =>
      R.checkUsername(db, { id, username });
  const code = (c: string) => (e: unknown) => (e as R.RuleError).code === c;
  for (const bad of ['', 'ab', 'Two Words', 'கவிதா'])
    assert.throws(check(bad), code('bad_username'));
  assert.throws(check('kavitha'), code('username_taken'));
  check('kavitha', 'u1')();
  check('new.person-1')();
});

test('changing the time keeps the number and moves the places', () => {
  const code = (c: string) => (e: unknown) => (e as R.RuleError).code === c;
  const { db, booking } = R.createBooking(load(), input(), NOW, 'OAT-T1');
  const other = db.slots.find(
    (s) =>
      s.festivalId === booking.festivalId &&
      s.id !== FREE &&
      R.slotState(db, s, NOW) === 'open' &&
      R.placesLeft(db, s) >= booking.people,
  )!;
  const move = (slotId: string, from = db, now = NOW) =>
    R.changeSlot(from, 'OAT-T1', slotId, now, 'Devotee');
  const next = move(other.id);
  const moved = next.bookings.find((b) => b.ref === 'OAT-T1')!;
  assert.equal(moved.slotId, other.id);
  assert.equal(moved.date, other.date);
  assert.equal(R.bookedCount(next, FREE), R.bookedCount(db, FREE) - booking.people);
  assert.equal(R.bookedCount(next, other.id), R.bookedCount(db, other.id) + booking.people);
  assert.throws(() => move(FREE), code('same_slot'));
  assert.throws(() => move(FULL), code('slot_full'));
  assert.throws(() => move(other.id, db, '2026-12-22T13:59'), code('cancel_late'));
  const gone = R.cancelBooking(db, 'OAT-T1', NOW, 'Devotee', '', false);
  assert.throws(() => move(other.id, gone), code('not_active'));
});
test('changing the time waits for approval again, and allows one booking a day', () => {
  const code = (c: string) => (e: unknown) => (e as R.RuleError).code === c;
  const start = load();
  const [first, second] = start.slots.filter(
    (s) => s.festivalId === 'vaikunta' && s.date === '2026-12-22' && s.id !== FREE,
  );
  const { db } = R.createBooking(start, input(), NOW, 'OAT-T1');
  const strict = {
    ...db,
    festivals: db.festivals.map((f) => ({ ...f, needsApproval: true })),
  };
  const moved = R.changeSlot(strict, 'OAT-T1', first.id, NOW, 'Devotee');
  assert.equal(moved.bookings.find((b) => b.ref === 'OAT-T1')!.status, 'pending');
  const twin = { ...db.bookings[0], ref: 'OAT-T2', key: 'k2', slotId: second.id };
  const two = { ...db, bookings: [twin, ...db.bookings] };
  assert.throws(
    () => R.changeSlot(two, 'OAT-T1', first.id, NOW, 'Devotee'),
    code('duplicate_mobile'),
  );
});
test('temple details: complete, with a real phone number, link and hours', () => {
  const db = load();
  const code = (c: string) => (e: unknown) => (e as R.RuleError).code === c;
  const save = (change: object) => R.saveTemple(db, { ...db.temple, ...change }, NOW, 'Test');
  const [morning, evening] = db.temple.hours;
  assert.equal(save({ phone: '04298 123456' }).temple.phone, '04298 123456');
  assert.ok(save({}).templeEdited);
  assert.deepEqual(save({ hours: [evening, morning] }).temple.hours, [morning, evening]);
  assert.throws(() => save({ phone: '12' }), code('bad_phone'));
  assert.throws(() => save({ mapUrl: 'javascript:alert(1)' }), code('bad_link'));
  assert.throws(() => save({ name: { ta: '', en: 'x' } }), code('required'));
  assert.throws(() => save({ deity: { ta: 'அ', en: '' } }), code('required'));
  assert.throws(() => save({ hours: [] }), code('required'));
  assert.throws(() => save({ hours: [{ ...morning, to: '05:00' }] }), code('bad_time'));
});
