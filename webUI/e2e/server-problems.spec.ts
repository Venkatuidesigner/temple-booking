import { Page } from '@playwright/test';
import { choose, expect, makeBooking, newMobile, openAdmin, test } from './support/steps';

/** Fills the booking form up to the last button. */
const fillBooking = async (page: Page) => {
  await page.goto('/#/book/vaikunta');
  await choose(page.getByRole('radio', { name: /^22 December/ }));
  await choose(page.getByRole('radio', { name: '2 PM – 4 PM' }));
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('textbox', { name: /^Name/ }).fill('Meena Test');
  await page.getByRole('textbox', { name: /^Mobile number/ }).fill(newMobile());
  await page.getByRole('button', { name: 'Continue' }).click();
};

test('the first page offers to try again', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByText('The temple data could not be loaded.')).toBeVisible();
  await page.unroute('**/api/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('a short break is not noticed', async ({ page }) => {
  let tries = 0;
  await page.route('**/api/public/site', (route) =>
    ++tries === 1 ? route.fulfill({ status: 503 }) : route.continue(),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(tries).toBe(2);
});

test('a booking without connection is kept and sent once more', async ({ page }) => {
  await fillBooking(page);
  let tries = 0;
  await page.route('**/api/bookings', (route) => {
    tries++;
    return route.abort();
  });
  const confirm = page.getByRole('button', { name: 'Confirm booking' });
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('There is no connection');
  expect(tries).toBe(1); // a change is never repeated by itself
  await page.unroute('**/api/bookings');
  await confirm.click();
  await expect(page.getByRole('heading', { name: 'Your booking is confirmed' })).toBeVisible();
});

const ANSWERS = [
  { status: 429, text: 'Too many tries.' },
  { status: 500, text: 'Something went wrong.' },
  { status: 502, text: 'There is no connection' },
  { status: 504, text: 'The server took too long' },
];
for (const { status, text } of ANSWERS) {
  test(`answer ${status} is explained`, async ({ page }) => {
    await fillBooking(page);
    await page.route('**/api/bookings', (route) =>
      route.fulfill({ status, contentType: 'text/html', body: '<h1>Error</h1>' }),
    );
    await page.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(page.getByRole('alert')).toContainText(text);
  });
}

test('a server that does not answer is given up', async ({ page }) => {
  await page.clock.install();
  await fillBooking(page);
  await page.route('**/api/bookings', () => undefined); // never answered
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(page.getByText('Please wait…').first()).toBeVisible();
  await page.clock.runFor(21_000);
  await expect(page.getByRole('alert')).toContainText('The server took too long');
});

test('places taken by someone else are explained', async ({ page }) => {
  await fillBooking(page);
  await page.route('**/api/bookings', (route) =>
    route.fulfill({ status: 409, json: { code: 'slot_full', detail: '0' } }),
  );
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(page.getByRole('alert')).toContainText('Not enough places are left');
});

test('an ended sign-in opens the login page', async ({ page }) => {
  const { ref } = await makeBooking(page);
  await openAdmin(page, 'bookings', 'Bookings');
  await page.getByRole('searchbox', { name: /^Booking number/ }).fill(ref);
  await page.getByRole('row').filter({ hasText: ref }).getByRole('button').click();
  await page.route('**/api/admin/**', (route) =>
    route.fulfill({ status: 401, json: { code: 'signed_out', detail: '' } }),
  );
  await page.getByLabel('Reason for cancelling').fill('Test');
  await page.getByRole('button', { name: 'Cancel this booking' }).click();
  await expect(page).toHaveURL(/#\/login/);
  await expect(page.getByRole('alert')).toContainText('Your sign-in has ended');
});
