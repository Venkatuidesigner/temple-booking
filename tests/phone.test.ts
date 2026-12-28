import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMobile, mobileDigits } from '../src/app/shared/forms/phone.ts';
import { addMonths, monthDays } from '../src/app/shared/month.ts';

test('mobile numbers are stored as ten digits however they are written', () => {
  for (const text of [
    '9876543210',
    '98765 43210',
    '+91 98765-43210',
    '919876543210',
    '09876543210',
  ])
    assert.equal(mobileDigits(text), '9876543210');
});
test('a number that begins with 91 is kept', () => {
  assert.equal(mobileDigits('9123456789'), '9123456789');
  assert.equal(mobileDigits('91234567890'), '9123456789');
});
test('mobile numbers are shown five and five', () => {
  assert.equal(formatMobile('9876543210'), '98765 43210');
  assert.equal(formatMobile('98765'), '98765');
  assert.equal(formatMobile('abc'), '');
});
test('month grid starts under the right weekday', () => {
  const march = monthDays('2027-03'); // 1 March 2027 is a Monday
  assert.deepEqual(march.slice(0, 2), [null, '2027-03-01']);
  assert.equal(march.at(-1), '2027-03-31');
});
test('changing month keeps the day inside the month', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonths('2027-12-15', 1), '2028-01-15');
});
