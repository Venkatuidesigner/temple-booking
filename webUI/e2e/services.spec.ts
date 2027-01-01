import { choose, closeMessage, expect, newMobile, openAdmin, test } from './support/steps';

test('a devotee books a pooja and the office sees it', async ({ page }) => {
  const mobile = newMobile();
  await page.goto('/#/services');
  const archana = page.getByRole('article').filter({ hasText: 'Archana' });
  await archana.getByRole('button', { name: 'Book' }).click();
  await choose(archana.getByRole('radio', { name: /21\s*December/ }));
  await archana.getByRole('textbox', { name: /^Name/ }).fill('Pooja Test');
  await archana.getByRole('textbox', { name: /^Mobile number/ }).fill(mobile);
  await archana.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(archana.getByText(/Booked\. Your number is SVC-/)).toBeVisible();

  await openAdmin(page, 'services', 'Poojas and services');
  await expect(page.getByRole('gridcell', { name: mobile })).toBeVisible();
});

test('the office changes how many can book in a day', async ({ page }) => {
  await openAdmin(page, 'services', 'Poojas and services');
  await page.locator('#thirumanjanamp').fill('7');
  const form = page.locator('form').filter({ hasText: 'Thirumanjanam' });
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByRole('button', { name: 'Save' })).toBeEnabled();
  await page.reload();
  await expect(page.locator('#thirumanjanamp')).toHaveValue('7');
});

test('the office switches service booking off and on', async ({ page }) => {
  await openAdmin(page, 'settings', 'General');
  const offer = page.getByRole('checkbox', { name: 'Offer pooja and service booking' });
  await offer.uncheck();
  await page.getByRole('button', { name: 'Save' }).click();
  await closeMessage(page, 'Saved');
  await page.goto('/#/services');
  await expect(page.getByText('Service booking is not offered at present.')).toBeVisible();

  await page.goto('/#/admin/settings');
  await offer.check();
  await page.getByRole('button', { name: 'Save' }).click();
  await closeMessage(page, 'Saved');
  await page.goto('/#/services');
  await expect(page.getByRole('article').filter({ hasText: 'Archana' })).toBeVisible();
});
