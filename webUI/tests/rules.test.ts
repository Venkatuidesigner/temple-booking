import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as rules from '../src/app/core/rules.ts';
import type { Db, Role } from '../src/app/core/models.ts';

const readJson = (name: string) =>
  JSON.parse(readFileSync(new URL(`../public/data/${name}.json`, import.meta.url), 'utf8'));
const load = (): Db => ({
  temple: readJson('temple'),
  settings: readJson('settings'),
  users: readJson('users'),
  roles: [],
  festivals: readJson('festivals'),
  pictures: readJson('pictures'),
  slots: readJson('slots'),
  bookings: readJson('bookings'),
  services: readJson('services'),
  serviceBookings: [],
  announcements: readJson('announcements'),
  audit: readJson('audit'),
});
const NOW = '2026-12-18T06:40';
const FREE = 'vaikunta-2026-12-22-14';
const FULL = 'vaikunta-2026-12-20-06';
const input = (changes = {}) => ({
  key: 'k1',
  slotId: FREE,
  name: 'Test Person',
  mobile: '9876543210',
  people: 2,
  assist: false,
  ...changes,
});
const code = (wanted: string) => (problem: unknown) =>
  problem instanceof rules.RuleError && problem.code === wanted;
const slot = (db: Db, id: string) => db.slots.find((slot) => slot.id === id)!;

test('dummy data never exceeds capacity', () => {
  const db = load();
  for (const slot of db.slots) assert.ok(rules.placesLeft(db, slot) >= 0, slot.id);
});
test('dummy data has one active booking per mobile and date', () => {
  const keys = load()
    .bookings.filter(rules.isActive)
    .map((booking) => booking.mobile + booking.date);
  assert.equal(new Set(keys).size, keys.length);
});
test('successful booking takes places and is logged', () => {
  const db = load();
  const before = rules.placesLeft(db, slot(db, FREE));
  const result = rules.createBooking(db, input(), NOW, 'A');
  assert.equal(rules.placesLeft(result.db, slot(db, FREE)), before - 2);
  assert.equal(result.booking.status, 'confirmed');
  assert.equal(result.db.audit[0].action, 'Booking created');
});
test('invalid mobile, name, email and people are refused', () => {
  const db = load();
  for (const mobile of ['12345', '1234567890', '98765 43210', ''])
    assert.throws(() => rules.createBooking(db, input({ mobile }), NOW, 'A'), code('bad_mobile'));
  assert.throws(() => rules.createBooking(db, input({ name: ' ' }), NOW, 'A'), code('bad_name'));
  assert.throws(() => rules.createBooking(db, input({ email: 'x@' }), NOW, 'A'), code('bad_email'));
  for (const people of [0, 7, 1.5, NaN])
    assert.throws(() => rules.createBooking(db, input({ people }), NOW, 'A'), code('bad_people'));
});
test('full slot is refused', () => {
  assert.throws(
    () => rules.createBooking(load(), input({ slotId: FULL }), NOW, 'A'),
    code('slot_full'),
  );
});
test('1,000 requests for 200 places fill it exactly', () => {
  let db = load();
  db = { ...db, bookings: db.bookings.filter((booking) => booking.slotId !== FREE) };
  let ok = 0;
  for (let number = 0; number < 1000; number++)
    try {
      db = rules.createBooking(
        db,
        input({ key: 'r' + number, mobile: String(7000000000 + number), people: 1 + (number % 3) }),
        NOW,
        'R' + number,
      ).db;
      ok++;
    } catch (problem) {
      assert.ok(code('slot_full')(problem));
    }
  assert.equal(rules.bookedCount(db, FREE), 200);
  assert.ok(ok < 1000);
});
test('same request key returns the first booking', () => {
  const first = rules.createBooking(load(), input(), NOW, 'A');
  const second = rules.createBooking(first.db, input(), NOW, 'B');
  assert.equal(second.booking.ref, 'A');
  assert.equal(second.db, first.db);
});
test('one active booking per mobile and date; allowed again after cancelling', () => {
  const first = rules.createBooking(load(), input(), NOW, 'A');
  assert.throws(
    () => rules.createBooking(first.db, input({ key: 'k2' }), NOW, 'B'),
    code('duplicate_mobile'),
  );
  const cancelled = rules.cancelBooking(first.db, 'A', NOW, 'Devotee', '', false);
  assert.equal(rules.createBooking(cancelled, input({ key: 'k2' }), NOW, 'B').booking.ref, 'B');
});
test('booking after the closing time or in a closed slot is refused', () => {
  assert.throws(
    () => rules.createBooking(load(), input(), '2026-12-21T18:00', 'A'),
    code('slot_closed'),
  );
  assert.throws(
    () => rules.createBooking(rules.setSlotOpen(load(), FREE, false, NOW, 'x'), input(), NOW, 'A'),
    code('slot_closed'),
  );
});
test('cancelling returns places, once, and only before the cut-off', () => {
  const db = load();
  const first = rules.createBooking(db, input(), NOW, 'A');
  const cancelled = rules.cancelBooking(first.db, 'A', NOW, 'Devotee', '', false);
  assert.equal(
    rules.placesLeft(cancelled, slot(cancelled, FREE)),
    rules.placesLeft(db, slot(db, FREE)),
  );
  assert.throws(
    () => rules.cancelBooking(cancelled, 'A', NOW, 'Devotee', '', false),
    code('not_active'),
  );
  assert.equal(rules.cancelDeadline(db, slot(db, FREE)), '2026-12-22T02:00');
  assert.throws(
    () => rules.cancelBooking(first.db, 'A', '2026-12-22T02:01', 'Devotee', '', false),
    code('cancel_late'),
  );
});
test('second check-in is refused unless authorised', () => {
  const first = rules.checkIn(load(), 'OAT-GATE2', 1, NOW, 'Selvi');
  assert.throws(() => rules.checkIn(first, 'OAT-GATE2', 1, NOW, 'Selvi'), code('already_in'));
  assert.equal(
    rules.checkIn(first, 'OAT-GATE2', 1, NOW, 'Admin', true).audit[0].action,
    'Repeat check-in allowed',
  );
});
test('walk-in quota holds', () => {
  const id = 'margazhi-2026-12-18-06';
  assert.equal(slot(rules.addWalkIns(load(), id, 14, NOW, 'x'), id).walkIns, 20);
  assert.throws(() => rules.addWalkIns(load(), id, 15, NOW, 'x'), code('walkin_full'));
});
test('capacity cannot go below what is booked, slots cannot overlap', () => {
  const db = load();
  const other = slot(db, FULL);
  assert.throws(
    () => rules.saveSlot(db, { ...other, capacity: 199 }, NOW, 'x'),
    code('below_booked'),
  );
  assert.throws(
    () => rules.saveSlot(db, { ...other, id: 'new', start: '07:00', end: '09:00' }, NOW, 'x'),
    code('slot_overlap'),
  );
});
test('approval festivals hold places while pending; rejection returns them', () => {
  const db = load();
  const id = 'lamp-2027-01-29-16';
  const first = rules.createBooking(db, input({ slotId: id }), NOW, 'A');
  assert.equal(first.booking.status, 'pending');
  assert.throws(() => rules.checkIn(first.db, 'A', 1, NOW, 'x'), code('not_approved'));
  assert.equal(
    rules.placesLeft(rules.decideBooking(first.db, 'A', false, NOW, 'x'), slot(db, id)),
    rules.placesLeft(db, slot(db, id)),
  );
});
test('emergency stop closes the date and publishes a notice', () => {
  const db = rules.emergencyStop(load(), 'vaikunta', '2026-12-22', { ta: 'அ', en: 'a' }, NOW, 'x');
  assert.equal(rules.slotState(db, slot(db, FREE), NOW), 'notopen');
  assert.ok(db.announcements[0].urgent);
});
test('service capacity holds', () => {
  let db = load();
  for (let number = 0; number < 5; number++)
    db = rules.bookService(
      db,
      {
        key: 's' + number,
        serviceId: 'thirumanjanam',
        date: '2026-12-20',
        name: 'Test',
        mobile: String(7000000000 + number),
      },
      NOW,
      'S' + number,
    ).db;
  assert.throws(
    () =>
      rules.bookService(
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
  const db = rules.savePicture(load(), picture, NOW, 'T');
  assert.equal(db.pictures.at(-1)!.id, 'p1');
  assert.equal(db.audit[0].action, 'Picture added');
  assert.equal(rules.savePicture(db, picture, NOW, 'T').pictures.length, db.pictures.length);
  assert.throws(() => rules.savePicture(db, { ...picture, src: '' }, NOW, 'T'), code('required'));
  assert.throws(
    () => rules.savePicture(db, { ...picture, name: { ta: ' ', en: 'Photo' } }, NOW, 'T'),
    code('required'),
  );
  assert.ok(
    !rules.deletePicture(db, 'p1', NOW, 'T').pictures.some((picture) => picture.id === 'p1'),
  );
});
test('a picture used by a festival cannot be removed', () => {
  const db = load();
  for (const festival of db.festivals)
    assert.ok(
      db.pictures.some((picture) => picture.id === festival.art),
      festival.id,
    );
  assert.throws(() => rules.deletePicture(db, db.festivals[0].art, NOW, 'T'), code('picture_used'));
});

test('custom roles: checked when saved, kept while someone has them', () => {
  const role: Role = { id: 'r1', name: { en: 'Clerk', ta: 'எழுத்தர்' }, areas: ['bookings', 'gate'] };
  const save = (other: Partial<Role> = {}) =>
    rules.saveRole(load(), { ...role, ...other }, NOW, 'Test');
  assert.throws(() => save({ name: { en: ' ', ta: 'x' } }), code('required'));
  assert.throws(() => save({ areas: [] }), code('role_areas'));
  assert.throws(() => save({ areas: ['roles'] }), code('role_areas'));
  assert.throws(() => save({ id: 'admin' }), code('not_found'));
  assert.throws(() => save({ name: { en: 'gate STAFF', ta: 'x' } }), code('role_name'));
  const db = save();
  assert.deepEqual(rules.roleOf(db, { role: 'r1' })?.areas, ['bookings', 'gate']);
  const used = {
    ...db,
    users: [{ id: 'x', name: 'A B', username: 'ab', role: 'r1', active: true }],
  };
  assert.throws(() => rules.deleteRole(used, 'r1', NOW, 'Test'), code('role_used'));
  assert.equal(rules.deleteRole(db, 'r1', NOW, 'Test').roles.length, 0);
});

test('people can only manage roles that open less than their own', () => {
  const [top, admin, staff] = rules.allRoles(load());
  const helper: Role = { id: 'h', name: staff.name, areas: ['bookings', 'users'] };
  assert.ok(rules.canManage(top, admin));
  assert.ok(rules.canManage(admin, staff));
  assert.ok(!rules.canManage(admin, admin));
  assert.ok(!rules.canManage(admin, top));
  assert.ok(!rules.canManage(staff, staff));
  assert.ok(!rules.canManage(helper, staff)); // the helper cannot open the gate
});

test('usernames: plain letters, and one person each', () => {
  const db = load();
  const check =
    (username: string, id = 'new') =>
    () =>
      rules.checkUsername(db, { id, username });
  for (const bad of ['', 'ab', 'Two Words', 'கவிதா'])
    assert.throws(check(bad), code('bad_username'));
  assert.throws(check('kavitha'), code('username_taken'));
  check('kavitha', 'u1')();
  check('new.person-1')();
});

test('changing the time keeps the number and moves the places', () => {
  const { db, booking } = rules.createBooking(load(), input(), NOW, 'OAT-T1');
  const other = db.slots.find(
    (slot) =>
      slot.festivalId === booking.festivalId &&
      slot.id !== FREE &&
      rules.slotState(db, slot, NOW) === 'open' &&
      rules.placesLeft(db, slot) >= booking.people,
  )!;
  const move = (slotId: string, from = db, now = NOW) =>
    rules.changeSlot(from, 'OAT-T1', slotId, now, 'Devotee');
  const next = move(other.id);
  const moved = next.bookings.find((booking) => booking.ref === 'OAT-T1')!;
  assert.equal(moved.slotId, other.id);
  assert.equal(moved.date, other.date);
  assert.equal(rules.bookedCount(next, FREE), rules.bookedCount(db, FREE) - booking.people);
  assert.equal(rules.bookedCount(next, other.id), rules.bookedCount(db, other.id) + booking.people);
  assert.throws(() => move(FREE), code('same_slot'));
  assert.throws(() => move(FULL), code('slot_full'));
  assert.throws(() => move(other.id, db, '2026-12-22T13:59'), code('cancel_late'));
  const gone = rules.cancelBooking(db, 'OAT-T1', NOW, 'Devotee', '', false);
  assert.throws(() => move(other.id, gone), code('not_active'));
});
test('changing the time waits for approval again, and allows one booking a day', () => {
  const start = load();
  const [first, second] = start.slots.filter(
    (slot) => slot.festivalId === 'vaikunta' && slot.date === '2026-12-22' && slot.id !== FREE,
  );
  const { db } = rules.createBooking(start, input(), NOW, 'OAT-T1');
  const strict = {
    ...db,
    festivals: db.festivals.map((festival) => ({ ...festival, needsApproval: true })),
  };
  const moved = rules.changeSlot(strict, 'OAT-T1', first.id, NOW, 'Devotee');
  assert.equal(moved.bookings.find((booking) => booking.ref === 'OAT-T1')!.status, 'pending');
  const twin = { ...db.bookings[0], ref: 'OAT-T2', key: 'k2', slotId: second.id };
  const two = { ...db, bookings: [twin, ...db.bookings] };
  assert.throws(
    () => rules.changeSlot(two, 'OAT-T1', first.id, NOW, 'Devotee'),
    code('duplicate_mobile'),
  );
});
test('temple details: complete, with a real phone number, link and hours', () => {
  const db = load();
  const save = (change: object) => rules.saveTemple(db, { ...db.temple, ...change }, NOW, 'Test');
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
test('gate day counts people and hides the full mobile number', () => {
  const before = rules.gateDay(load(), NOW);
  const db = rules.checkIn(load(), 'OAT-GATE2', 1, NOW, 'Selvi');
  const after = rules.gateDay(db, NOW);
  const arrived = (day: typeof after) => day.slots.reduce((total, slot) => total + slot.arrived, 0);
  assert.ok(after.slots.every((slot) => slot.date === '2026-12-18'));
  assert.equal(arrived(after), arrived(before) + 1);
  assert.equal(after.arrivals[0].ref, 'OAT-GATE2');
  assert.equal(after.arrivals[0].mobileEnd.length, 4);
  assert.ok(!('mobile' in after.arrivals[0]));
});
test('gate search takes a short number, a full one or a mobile number', () => {
  const db = load();
  const { mobile } = db.bookings.find((booking) => booking.ref === 'OAT-GATE2')!;
  for (const text of ['gate2', ' OAT-GATE2 ', mobile])
    assert.equal(rules.searchGate(db, text, NOW)[0].ref, 'OAT-GATE2');
  assert.deepEqual(rules.searchGate(db, 'NONE2', NOW), []);
});
test('counts from the server are used when they are there', () => {
  const db = load();
  const counted = {
    ...db,
    bookings: [],
    slots: db.slots.map((slot) => (slot.id === FREE ? { ...slot, booked: 7 } : slot)),
    services: db.services.map((service) => ({ ...service, left: { [service.dates[0]]: 3 } })),
  };
  assert.equal(rules.bookedCount(counted, FREE), 7);
  assert.equal(rules.serviceLeft(counted, db.services[0].id, db.services[0].dates[0]), 3);
});
