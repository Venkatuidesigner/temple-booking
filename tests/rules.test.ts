import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/app/core/rules.ts';
import type { Db } from '../src/app/core/models.ts';

const j = (n: string) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
const load = (): Db => ({ temple: j('temple'), settings: j('settings'), users: j('users'), festivals: j('festivals'), slots: j('slots'), bookings: j('bookings'), services: j('services'), serviceBookings: [], announcements: j('announcements'), audit: j('audit') });
const NOW = '2026-12-28T06:40', FREE = 'annual-2027-01-17-14', FULL = 'annual-2027-01-15-06';
const input = (o = {}) => ({ key: 'k1', slotId: FREE, name: 'Test Person', mobile: '9876543210', people: 2, assist: false, ...o });
const code = (c: string) => (e: unknown) => e instanceof R.RuleError && e.code === c;
const slot = (db: Db, id: string) => db.slots.find(s => s.id === id)!;

test('dummy data never exceeds capacity', () => { const db = load(); for (const s of db.slots) assert.ok(R.placesLeft(db, s) >= 0, s.id); });
test('dummy data has one active booking per mobile and date', () => { const k = load().bookings.filter(R.isActive).map(b => b.mobile + b.date); assert.equal(new Set(k).size, k.length); });
test('successful booking takes places and is logged', () => {
  const db = load(), before = R.placesLeft(db, slot(db, FREE)), r = R.createBooking(db, input(), NOW, 'A');
  assert.equal(R.placesLeft(r.db, slot(db, FREE)), before - 2); assert.equal(r.booking.status, 'confirmed'); assert.equal(r.db.audit[0].action, 'Booking created');
});
test('invalid mobile, name, email and people are refused', () => {
  const db = load();
  for (const m of ['12345', '1234567890', '98765 43210', '']) assert.throws(() => R.createBooking(db, input({ mobile: m }), NOW, 'A'), code('bad_mobile'));
  assert.throws(() => R.createBooking(db, input({ name: ' ' }), NOW, 'A'), code('bad_name'));
  assert.throws(() => R.createBooking(db, input({ email: 'x@' }), NOW, 'A'), code('bad_email'));
  for (const p of [0, 7, 1.5, NaN]) assert.throws(() => R.createBooking(db, input({ people: p }), NOW, 'A'), code('bad_people'));
});
test('full slot is refused', () => { assert.throws(() => R.createBooking(load(), input({ slotId: FULL }), NOW, 'A'), code('slot_full')); });
test('1,000 requests for 200 places fill it exactly', () => {
  let db = load(); db = { ...db, bookings: db.bookings.filter(b => b.slotId !== FREE) }; let ok = 0;
  for (let i = 0; i < 1000; i++) try { db = R.createBooking(db, input({ key: 'r' + i, mobile: String(7000000000 + i), people: 1 + i % 3 }), NOW, 'R' + i).db; ok++; } catch (e) { assert.ok(code('slot_full')(e)); }
  assert.equal(R.bookedCount(db, FREE), 200); assert.ok(ok < 1000);
});
test('same request key returns the first booking', () => {
  const a = R.createBooking(load(), input(), NOW, 'A'), b = R.createBooking(a.db, input(), NOW, 'B'); assert.equal(b.booking.ref, 'A'); assert.equal(b.db, a.db);
});
test('one active booking per mobile and date; allowed again after cancelling', () => {
  const a = R.createBooking(load(), input(), NOW, 'A'); assert.throws(() => R.createBooking(a.db, input({ key: 'k2' }), NOW, 'B'), code('duplicate_mobile'));
  const c = R.cancelBooking(a.db, 'A', NOW, 'Devotee', '', false); assert.equal(R.createBooking(c, input({ key: 'k2' }), NOW, 'B').booking.ref, 'B');
});
test('booking after the closing time or in a closed slot is refused', () => {
  assert.throws(() => R.createBooking(load(), input(), '2027-01-16T18:00', 'A'), code('slot_closed'));
  assert.throws(() => R.createBooking(R.setSlotOpen(load(), FREE, false, NOW, 'x'), input(), NOW, 'A'), code('slot_closed'));
});
test('cancelling returns places, once, and only before the cut-off', () => {
  const db = load(), a = R.createBooking(db, input(), NOW, 'A'), c = R.cancelBooking(a.db, 'A', NOW, 'Devotee', '', false);
  assert.equal(R.placesLeft(c, slot(c, FREE)), R.placesLeft(db, slot(db, FREE)));
  assert.throws(() => R.cancelBooking(c, 'A', NOW, 'Devotee', '', false), code('not_active'));
  assert.equal(R.cancelDeadline(db, slot(db, FREE)), '2027-01-17T02:00');
  assert.throws(() => R.cancelBooking(a.db, 'A', '2027-01-17T02:01', 'Devotee', '', false), code('cancel_late'));
});
test('second check-in is refused unless authorised', () => {
  const a = R.checkIn(load(), 'OAT-GATE2', 1, NOW, 'Selvi'); assert.throws(() => R.checkIn(a, 'OAT-GATE2', 1, NOW, 'Selvi'), code('already_in'));
  assert.equal(R.checkIn(a, 'OAT-GATE2', 1, NOW, 'Admin', true).audit[0].action, 'Repeat check-in allowed');
});
test('walk-in quota holds', () => { const id = 'margazhi-2026-12-28-06'; assert.equal(slot(R.addWalkIns(load(), id, 14, NOW, 'x'), id).walkIns, 20); assert.throws(() => R.addWalkIns(load(), id, 15, NOW, 'x'), code('walkin_full')); });
test('capacity cannot go below what is booked, slots cannot overlap', () => {
  const db = load(), s = slot(db, FULL); assert.throws(() => R.saveSlot(db, { ...s, capacity: 199 }, NOW, 'x'), code('below_booked'));
  assert.throws(() => R.saveSlot(db, { ...s, id: 'new', start: '07:00', end: '09:00' }, NOW, 'x'), code('slot_overlap'));
});
test('approval festivals hold places while pending; rejection returns them', () => {
  const db = load(), id = 'thai-friday-2027-01-29-16', a = R.createBooking(db, input({ slotId: id }), NOW, 'A'); assert.equal(a.booking.status, 'pending');
  assert.throws(() => R.checkIn(a.db, 'A', 1, NOW, 'x'), code('not_approved'));
  assert.equal(R.placesLeft(R.decideBooking(a.db, 'A', false, NOW, 'x'), slot(db, id)), R.placesLeft(db, slot(db, id)));
});
test('emergency stop closes the date and publishes a notice', () => {
  const db = R.emergencyStop(load(), 'annual', '2027-01-17', { ta: 'அ', en: 'a' }, NOW, 'x'); assert.equal(R.slotState(db, slot(db, FREE), NOW), 'notopen'); assert.ok(db.announcements[0].urgent);
});
test('service capacity holds', () => {
  let db = load(); for (let i = 0; i < 5; i++) db = R.bookService(db, { key: 's' + i, serviceId: 'abhishekam', date: '2027-01-15', name: 'Test', mobile: String(7000000000 + i) }, NOW, 'S' + i).db;
  assert.throws(() => R.bookService(db, { key: 'z', serviceId: 'abhishekam', date: '2027-01-15', name: 'Test', mobile: '7999999999' }, NOW, 'Z'), code('slot_full'));
});
