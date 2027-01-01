import { Page } from '@playwright/test';
import { choose, expect, makeBooking, newMobile, test } from './support/steps';

const chooseTime = async (page: Page, day: RegExp, time: string) => {
  await choose(page.getByRole('radio', { name: day }));
  await choose(page.getByRole('radio', { name: time }));
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Your details' })).toBeVisible();
};
const fillDetails = async (page: Page, name: string, mobile: string) => {
  await page.getByRole('textbox', { name: /^Name/ }).fill(name);
  await page.getByRole('textbox', { name: /^Mobile number/ }).fill(mobile);
  await page.getByRole('button', { name: 'Continue' }).click();
};

test('a devotee books a visit and finds it again', async ({ page }) => {
  const mobile = newMobile();
  await page.goto('/#/book/vaikunta');
  await chooseTime(page, /^21 December/, '2 PM – 4 PM');
  await page.getByRole('button', { name: 'One more' }).click();
  await expect(page.locator('app-qty output')).toHaveText('3');
  await fillDetails(page, 'Meena Test', mobile);

  await expect(page.getByRole('heading', { name: 'Check and confirm' })).toBeVisible();
  await expect(page.getByText('Meena Test')).toBeVisible();
  await expect(page.getByText('3 people')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm booking' }).click();

  await expect(page.getByRole('heading', { name: 'Your booking is confirmed' })).toBeVisible();
  const ref = await page.locator('.ticket .ref').innerText();
  expect(ref).toMatch(/^OAT-/);
  await expect(page.locator('.ticket app-qr svg')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Share on WhatsApp' })).toHaveAttribute(
    'href',
    new RegExp(`^https://wa\\.me/.*${ref}`),
  );
  const [ticket] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download' }).click(),
  ]);
  expect(ticket.suggestedFilename()).toContain(ref);

  await page.goto('/#/my-booking');
  await page.getByRole('textbox', { name: /^Booking number/ }).fill(ref.toLowerCase());
  await page.getByRole('textbox', { name: /^Mobile number/ }).fill(mobile);
  await page.getByRole('button', { name: 'Show my booking' }).click();
  await expect(page.locator('.ticket')).toContainText('Meena Test');
});

test('wrong details are explained', async ({ page }) => {
  await page.goto('/#/book/vaikunta');
  await chooseTime(page, /^22 December/, '12 PM – 2 PM');
  await fillDetails(page, '', newMobile());
  await expect(page.getByRole('alert')).toHaveText('Enter a name.');
  await fillDetails(page, 'Meena Test', '12345');
  await expect(page.getByRole('alert')).toContainText('10-digit mobile number');
  await expect(page.getByRole('heading', { name: 'Your details' })).toBeVisible();
});

test('a full time cannot be chosen', async ({ page }) => {
  await page.goto('/#/book/vaikunta');
  await choose(page.getByRole('radio', { name: /^20 December/ }));
  await expect(page.getByRole('radio', { name: '6 AM – 8 AM' })).toBeDisabled();
});

test('one mobile number books once for a day', async ({ page }) => {
  const { mobile } = await makeBooking(page, { slotId: 'vaikunta-2026-12-22-12' });
  await page.goto('/#/book/vaikunta');
  await chooseTime(page, /^22 December/, '2 PM – 4 PM');
  await fillDetails(page, 'Meena Test', mobile);
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(page.getByRole('alert')).toContainText('already has a booking for this date');
});

test('some festivals wait for the temple to approve', async ({ page }) => {
  await page.goto('/#/book/lamp');
  await expect(page.getByText('The temple approves each booking')).toBeVisible();
  await chooseTime(page, /^29 January/, '4 PM – 6 PM');
  await fillDetails(page, 'Meena Test', newMobile());
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your request has reached the temple' }),
  ).toBeVisible();
  await expect(page.locator('.ticket')).toContainText('Waiting for approval');
});
