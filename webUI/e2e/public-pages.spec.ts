import { expect, test } from './support/steps';

const PAGES = [
  { path: '', heading: 'Sri Ranganathar Temple' },
  { path: 'festivals', heading: 'Festivals' },
  { path: 'festivals/vaikunta', heading: 'Vaikunta Ekadasi' },
  { path: 'book', heading: 'Book a visit' },
  { path: 'my-booking', heading: 'Find my booking' },
  { path: 'services', heading: 'Poojas and services' },
  { path: 'temple', heading: /./ },
  { path: 'gallery', heading: 'Photos of the temple' },
  { path: 'help', heading: /./ },
  { path: 'privacy', heading: 'Privacy policy' },
  { path: 'login', heading: 'Staff sign-in' },
];

for (const { path, heading } of PAGES) {
  test(`/${path} opens and fits the screen`, async ({ page }) => {
    await page.goto(`/#/${path}`);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText('Sample data')).toHaveCount(0);
    const tooWide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(tooWide).toBeLessThanOrEqual(0);
  });
}

test('the menu leads to the pages', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Menu' });
  await menu.getByRole('link', { name: 'Festivals' }).click();
  await expect(page).toHaveURL(/#\/festivals$/);
  await menu.getByRole('link', { name: 'My booking' }).click();
  await expect(page.getByRole('heading', { name: 'Find my booking' })).toBeVisible();
  await menu.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/#\/$/);
});

test('the chosen language stays after opening the page again', async ({ page }) => {
  await page.goto('/#/book');
  await page.getByRole('button', { name: 'தமிழ்' }).click();
  const heading = page.getByRole('heading', { name: 'தரிசன முன்பதிவு', level: 1 });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
});

test('a festival leads to its own booking', async ({ page }) => {
  await page.goto('/#/festivals/vaikunta');
  await page.getByRole('link', { name: 'Book a visit', exact: true }).last().click();
  await expect(page).toHaveURL(/#\/book/);
});

test('a festival without booking says so', async ({ page }) => {
  await page.goto('/#/festivals/purattasi');
  await expect(page.getByText('Booking has not opened').first()).toBeVisible();
});

test('a wrong festival address does not break the page', async ({ page }) => {
  await page.goto('/#/festivals/nothing-here');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Festivals' })).toBeVisible();
});
