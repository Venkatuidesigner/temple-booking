import { Page } from '@playwright/test';
import { STAFF, closeMessage, expect, signIn, test } from './support/steps';

// These bookings are in the sample data, for 6 AM to 8 AM today by the server's clock.
const openGate = async (page: Page) => {
  await signIn(page, STAFF.gate);
  await expect(page.getByRole('heading', { name: 'Walk-ins' })).toBeVisible();
};
const check = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: 'Booking number or mobile' }).fill(text);
  await page.getByRole('button', { name: 'Check', exact: true }).click();
};
const card = (page: Page) => page.locator('section.card');

test('a family is checked in once', async ({ page }) => {
  await openGate(page);
  await check(page, 'OAT-6MWSQ');
  await expect(card(page)).toContainText('Valid booking');
  await expect(card(page)).toContainText('Ravi P');
  await card(page).getByRole('button', { name: 'One fewer' }).click();
  await card(page).getByRole('button', { name: 'Check in 1' }).click();
  await closeMessage(page, /checked in/i);
  await expect(page.locator('.log')).toContainText('OAT-6MWSQ');

  await check(page, 'OAT-6MWSQ');
  await expect(card(page)).toContainText('Already checked in');
  await expect(card(page).getByRole('button', { name: /^Check in/ })).toHaveCount(0);
});

test('a mobile number finds the booking', async ({ page }) => {
  await openGate(page);
  await check(page, '9000000002');
  await page
    .getByRole('button', { name: /Murugan K.*18 Dec/ })
    .first()
    .click();
  await expect(card(page)).toContainText('Murugan K');
});

test('a booking for another day is refused', async ({ page }) => {
  await openGate(page);
  await check(page, 'OAT-DEMO2');
  await expect(card(page)).toContainText('This booking is for 20 December, Sunday, not today.');
  await expect(card(page).getByRole('button', { name: /^Check in/ })).toHaveCount(0);
});

test('an unknown number is explained', async ({ page }) => {
  await openGate(page);
  await check(page, 'ZZZZZ');
  await expect(page.getByRole('alert')).toContainText('No booking matches');
});

test('people without a booking are counted up to the limit', async ({ page }) => {
  await openGate(page);
  const count = page.locator('.nums section').last().locator('p b');
  await expect(count).toHaveText('6');
  await page.getByRole('button', { name: '+1' }).click();
  await expect(count).toHaveText('7');
  await page.getByRole('button', { name: 'One fewer' }).click();
  await expect(count).toHaveText('6');
  for (const expected of ['11', '16']) {
    await page.getByRole('button', { name: '+5' }).click();
    await expect(count).toHaveText(expected);
  }
  await page.getByRole('button', { name: '+5' }).click();
  await expect(page.getByRole('alert')).toContainText('Only 4 more walk-ins');
});

test('old counts are marked when the connection is lost', async ({ page }) => {
  await page.clock.install();
  await openGate(page);
  await page.route('**/api/gate/today', (route) => route.abort());
  await page.clock.runFor(20_000);
  await expect(page.getByRole('alert')).toContainText('These counts may be old.');
  await expect(page.getByRole('heading', { name: 'Walk-ins' })).toBeVisible();
  await page.unroute('**/api/gate/today');
  await page.clock.runFor(20_000);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
