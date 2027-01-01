import {
  closeMessage,
  expect,
  makeBooking,
  newWord,
  openAdmin,
  rowWith,
  test,
} from './support/steps';

const PAGES = [
  { path: 'festivals', heading: 'Festivals' },
  { path: 'pictures', heading: 'Pictures' },
  { path: 'slots', heading: 'Slots' },
  { path: 'bookings', heading: 'Bookings' },
  { path: 'reports', heading: 'Reports' },
  { path: 'services', heading: 'Poojas and services' },
  { path: 'notices', heading: 'Announcements' },
  { path: 'settings', heading: 'General' },
  { path: 'settings/temple', heading: 'Temple details' },
  { path: 'settings/users', heading: 'Users' },
  { path: 'settings/roles', heading: 'Roles' },
];

test('every page opens from the side menu', async ({ page }) => {
  await openAdmin(page, '', 'Dashboard');
  const menu = page.getByRole('complementary');
  await menu.getByRole('button', { name: 'Settings' }).click();
  for (const { path, heading } of PAGES) {
    await menu.locator(`a[href="#/admin/${path}"]`).click();
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
});

test.describe('bookings', () => {
  const openBooking = async (page: import('@playwright/test').Page, ref: string) => {
    await openAdmin(page, 'bookings', 'Bookings');
    await page.getByRole('searchbox', { name: /^Booking number/ }).fill(ref);
    await rowWith(page, ref).getByRole('button', { name: 'View' }).click();
    return page.getByRole('dialog', { name: ref });
  };

  test('a waiting booking is approved', async ({ page }) => {
    const { ref, mobile } = await makeBooking(page, { slotId: 'lamp-2027-01-29-18' });
    const panel = await openBooking(page, ref);
    await expect(panel).toContainText(mobile);
    await expect(panel).toContainText('Waiting for approval');
    await panel.getByRole('button', { name: 'Approve' }).click();
    await expect(rowWith(page, ref)).toContainText('Confirmed');
  });

  test('a waiting booking is not approved', async ({ page }) => {
    const { ref } = await makeBooking(page, { slotId: 'lamp-2027-01-29-18' });
    const panel = await openBooking(page, ref);
    await panel.getByRole('button', { name: 'Reject' }).click();
    await expect(rowWith(page, ref)).toContainText('Not approved');
  });

  test('a cancelled booking needs a reason', async ({ page }) => {
    const { ref } = await makeBooking(page);
    const panel = await openBooking(page, ref);
    await panel.getByRole('button', { name: 'Cancel this booking' }).click();
    await expect(panel.getByRole('alert')).toBeVisible();
    await panel.getByLabel('Reason for cancelling').fill('The family asked for it');
    await panel.getByRole('button', { name: 'Cancel this booking' }).click();
    await expect(rowWith(page, ref)).toContainText('Cancelled');
  });

  test('the list is saved as a file', async ({ page }) => {
    await openAdmin(page, 'bookings', 'Bookings');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    expect(file.suggestedFilename()).toMatch(/\.csv$/);
  });
});

test('the report of a festival is saved as a file', async ({ page }) => {
  await openAdmin(page, 'reports', 'Reports');
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/\.csv$/);
});

test('an announcement reaches the website', async ({ page }) => {
  const text = `Gates open early ${newWord()}`;
  await openAdmin(page, 'notices', 'Announcements');
  await page.getByRole('button', { name: 'Add announcement' }).click();
  const panel = page.getByRole('dialog', { name: 'Add announcement' });
  await panel.getByRole('textbox', { name: /^Text in Tamil/ }).fill('நடை முன்னதாகத் திறக்கும்');
  await panel.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(panel.getByRole('alert')).toContainText('Fill in every required field');
  await panel.getByRole('textbox', { name: /^Text in English/ }).fill(text);
  await panel.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(panel).toBeHidden();
  await page.goto('/');
  await page.reload();
  await expect(page.getByText(text).first()).toBeVisible();
});

test('the days to keep names reach the booking page', async ({ page }) => {
  await openAdmin(page, 'settings', 'General');
  await expect(page.getByRole('button', { name: 'Reset sample data' })).toHaveCount(0);
  await page.locator('#m3').fill('75');
  await page.getByRole('button', { name: 'Save' }).click();
  await closeMessage(page, 'Saved');
  const { settings } = await (await page.request.get('/api/public/site')).json();
  expect(settings.retentionDays).toBe(75);
});

test('a new temple phone number reaches the website', async ({ page }) => {
  await openAdmin(page, 'settings/temple', 'Temple details');
  const save = page.getByRole('button', { name: 'Save' });
  await page.locator('#tphone').fill('12');
  await save.click();
  await expect(page.getByRole('alert')).toHaveText('Enter a valid phone number.');
  await page.locator('#tphone').fill('04298 200 300');
  await save.click();
  await closeMessage(page, 'Saved');
  await page.goto('/');
  await expect(page.getByRole('contentinfo').getByText('04298 200 300')).toBeVisible();
});

const CALLS = [
  { path: 'festivals', calls: ['festivals', 'pictures', 'slots'] },
  { path: 'pictures', calls: ['festivals', 'pictures'] },
  { path: 'slots', calls: ['festivals', 'slots'] },
  { path: 'bookings', calls: ['bookings', 'festivals', 'slots'] },
  { path: 'reports', calls: ['bookings', 'festivals', 'slots'] },
  { path: 'services', calls: ['service-bookings', 'services', 'settings'] },
  { path: 'notices', calls: ['announcements'] },
  { path: 'settings', calls: ['settings', 'temple'] },
  { path: 'settings/temple', calls: ['settings', 'temple'] },
  { path: 'settings/users', calls: ['roles', 'users'] },
  { path: 'settings/roles', calls: ['roles', 'users'] },
];
test('each click in the side menu reads the data of that page from the server', async ({
  page,
}) => {
  await openAdmin(page, 'festivals', 'Festivals');
  const menu = page.getByRole('complementary');
  await menu.getByRole('button', { name: 'Settings' }).click();
  await menu.locator('a[href="#/admin"]').first().click();
  await page.waitForTimeout(1_200); // the lists read while signing in count as new for a second
  let seen: string[] = [];
  page.on('response', (answer) => {
    const part = answer.url().split(/\/api\/(?:admin|public)\//)[1];
    if (part && answer.ok()) seen.push(part);
  });
  for (const { path, calls } of CALLS) {
    seen = [];
    await menu.locator(`a[href="#/admin/${path}"]`).click();
    await expect.poll(() => [...seen].sort(), { message: path }).toEqual(calls);
  }
});

test('temple details changed by someone else are shown', async ({ page }) => {
  await openAdmin(page, 'notices', 'Announcements');
  await page.waitForTimeout(1_200);
  await page.route('**/api/public/temple', async (route) => {
    const answer = await route.fetch();
    await route.fulfill({
      response: answer,
      json: { ...(await answer.json()), phone: '04298 111 222' },
    });
  });
  await page.goto('/#/admin/settings/temple');
  await expect(page.locator('#tphone')).toHaveValue('04298 111 222');
});
