import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Locator, Page, expect, test as base } from '@playwright/test';

/** The demo users from the README. They only exist in the sample data. */
export const STAFF = {
  superAdministrator: { username: 'kavitha', password: 'Temple@101' },
  templeAdministrator: { username: 'murugesan', password: 'Temple@102' },
  gate: { username: 'selvi', password: 'Gate@103' },
};

/** Every test starts in English and fails when the page reports an error of its own. */
export const test = base.extend<{ pageErrors: Error[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: Error[] = [];
      page.on('pageerror', (error) => errors.push(error));
      await page.addInitScript(() => {
        // Only the first time, so a test can switch to Tamil and open the page again.
        if (!localStorage.getItem('temple-lang')) localStorage.setItem('temple-lang', 'en');
      });
      await use(errors);
      expect(errors, 'errors reported by the page').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function signIn(page: Page, person: { username: string; password: string }) {
  await page.goto('/#/login');
  await page.getByRole('textbox', { name: 'Username' }).fill(person.username);
  await page.getByLabel('Password').fill(person.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Signs in and opens one page of the administration. */
export async function openAdmin(page: Page, path: string, heading: string) {
  await signIn(page, STAFF.superAdministrator);
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await page.goto(`/#/admin/${path}`);
  await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
}

/** A new number for each booking, because one number can book only once for a day. */
export const newMobile = () => `98${Math.floor(10_000_000 + Math.random() * 90_000_000)}`;
/** Makes names different when the same test runs again. */
export const newWord = () => Math.random().toString(36).slice(2, 8).replace(/\d/g, 'x');

interface NewBooking {
  slotId?: string;
  name?: string;
  people?: number;
}
/** Books straight through the API, for tests about what happens after the booking. */
export async function makeBooking(page: Page, booking: NewBooking = {}) {
  const mobile = newMobile();
  const answer = await page.request.post('/api/bookings', {
    data: {
      key: crypto.randomUUID(),
      slotId: booking.slotId ?? 'vaikunta-2026-12-22-12',
      name: booking.name ?? 'Test Devotee',
      mobile,
      people: booking.people ?? 2,
      assist: false,
    },
  });
  expect(answer.ok(), await answer.text()).toBe(true);
  const { ref } = await answer.json();
  return { ref: ref as string, mobile };
}

/** The last one-time code for this number. The test API writes it in its log instead of an SMS. */
export async function codeSentTo(mobile: string) {
  const logFile = join(__dirname, '..', '.server', 'api.log');
  const messages = new RegExp(`SMS to ${mobile}:.*?(\\d{6})`, 'g');
  let code = '';
  await expect(() => {
    code = [...readFileSync(logFile, 'utf8').matchAll(messages)].at(-1)?.[1] ?? '';
    expect(code).not.toBe('');
  }).toPass({ timeout: 5_000 });
  return code;
}

/** The round button itself lies under its text, so the text is clicked, as a person would. */
export async function choose(radio: Locator) {
  await radio.locator('xpath=..').click();
  await expect(radio).toBeChecked();
}

/** Chooses from our own select control. */
export async function select(page: Page, fieldId: string, option: string) {
  await page.locator(`#${fieldId}`).click();
  await page.locator(`#${fieldId}-panel`).getByRole('option', { name: option }).click();
}

interface Moment {
  /** As the calendar says it, such as "29 December, Tuesday". It must be in the month shown. */
  day?: string;
  /** Such as ["6", "30", "AM"]. */
  time?: [hour: string, minute: string, half: 'AM' | 'PM'];
}
/** Fills our own date and time control. */
export async function pickMoment(page: Page, fieldId: string, { day, time }: Moment) {
  await page.locator(`#${fieldId}`).click();
  const panel = page.locator(`#${fieldId}-panel`);
  if (day) await panel.getByRole('button', { name: day }).click();
  if (!time) return;
  const [hour, minute, half] = time;
  const pick = (group: string, name: string) =>
    panel.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click();
  await pick('Hour', hour);
  await pick('Minute', minute);
  await pick('AM or PM', half);
  await panel.getByRole('button', { name: 'Done' }).click();
}

/** Closes the message that says something worked. */
export async function closeMessage(page: Page, text: string | RegExp) {
  const message = page.getByRole('dialog', { name: text });
  await expect(message).toBeVisible();
  await message.getByRole('button', { name: 'OK' }).click();
  await expect(message).toBeHidden();
}

/** Answers yes to "Are you sure?". */
export async function agree(page: Page, question: string, button: string) {
  const dialog = page.getByRole('dialog', { name: question });
  await dialog.getByRole('button', { name: button, exact: true }).click();
  await expect(dialog).toBeHidden();
}

/** The row of an administration list that holds this text. */
export const rowWith = (page: Page, text: string): Locator =>
  page.getByRole('row').filter({ hasText: text });
