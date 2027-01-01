import { Page } from '@playwright/test';
import { choose, closeMessage, codeSentTo, expect, makeBooking, test } from './support/steps';

const find = async (page: Page, ref: string, mobile: string) => {
  await page.goto('/#/my-booking');
  await page.getByRole('textbox', { name: /^Booking number/ }).fill(ref);
  await page.getByRole('textbox', { name: /^Mobile number/ }).fill(mobile);
  await page.getByRole('button', { name: 'Show my booking' }).click();
};

test('a booking opens only with its own mobile number', async ({ page }) => {
  const { ref } = await makeBooking(page);
  await find(page, ref, '9811100000');
  await expect(page.getByRole('alert')).toContainText('No booking matches');
});

test('the time can be changed', async ({ page }) => {
  const { ref, mobile } = await makeBooking(page);
  await find(page, ref, mobile);
  await page.getByRole('button', { name: 'Change date or time' }).click();
  await choose(page.getByRole('radio', { name: /^21 December/ }));
  await choose(page.getByRole('radio', { name: '12 PM – 2 PM' }));
  await page.getByRole('button', { name: 'Save new time' }).click();
  await closeMessage(page, 'Your booking time is changed');
  await expect(page.locator('.ticket')).toContainText('21 December');
  await expect(page.locator('.ticket')).toContainText(ref);
});

test('a booking is cancelled only after a yes', async ({ page }) => {
  const { ref, mobile } = await makeBooking(page);
  await find(page, ref, mobile);
  const question = page.getByRole('dialog').filter({ hasText: 'Your places go to other devotees' });

  await page.getByRole('button', { name: 'Cancel this booking' }).click();
  await question.getByRole('button', { name: 'Keep it' }).click();
  await expect(question).toBeHidden();
  await expect(page.locator('.ticket')).toContainText('Confirmed');

  await page.getByRole('button', { name: 'Cancel this booking' }).click();
  await question.getByRole('button', { name: 'Cancel this booking' }).click();
  await closeMessage(page, 'The booking is cancelled');
  await expect(page.locator('.ticket')).toContainText('Cancelled');
  await expect(page.getByRole('button', { name: 'Change date or time' })).toHaveCount(0);
});

test('a forgotten booking number is found with a code', async ({ page }) => {
  const { ref, mobile } = await makeBooking(page);
  await page.goto('/#/my-booking');
  await page.getByRole('button', { name: 'Forgot your booking number?' }).click();
  await page.locator('#fm').fill(mobile);
  await page.getByRole('button', { name: 'Get code' }).click();

  const code = page.getByRole('textbox', { name: /^6-digit code/ });
  await expect(code).toBeVisible();
  const rightCode = await codeSentTo(mobile);
  await expect(page.getByText(rightCode)).toHaveCount(0); // never on the screen

  await code.fill(rightCode === '000000' ? '111111' : '000000');
  await page.getByRole('button', { name: 'Show my bookings' }).click();
  await expect(page.getByRole('alert')).toContainText('That code is not correct');

  await code.fill(rightCode);
  await page.getByRole('button', { name: 'Show my bookings' }).click();
  await page.getByRole('button', { name: new RegExp(ref) }).click();
  await expect(page.locator('.ticket')).toContainText(ref);
});
