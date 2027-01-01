import {
  STAFF,
  agree,
  closeMessage,
  expect,
  newWord,
  openAdmin,
  rowWith,
  select,
  signIn,
  test,
} from './support/steps';

test('a wrong password is refused', async ({ page }) => {
  await signIn(page, { ...STAFF.superAdministrator, password: 'not-this-one' });
  await expect(page.getByRole('alert')).toHaveText('The username or password is wrong.');
});

test('staff pages need a sign-in', async ({ page }) => {
  for (const path of ['admin', 'admin/settings/users', 'gate', 'change-password']) {
    await page.goto(`/#/${path}`);
    await expect(page).toHaveURL(/#\/login/);
  }
});

test('the sign-in stays after opening the page again, until signing out', async ({ page }) => {
  await openAdmin(page, 'bookings', 'Bookings');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
  await page.getByLabel('Account').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/#\/login/);
  await page.goto('/#/admin/bookings');
  await expect(page).toHaveURL(/#\/login/);
});

test('gate staff work at the gate only', async ({ page }) => {
  await signIn(page, STAFF.gate);
  await expect(page.getByRole('heading', { name: 'Gate', level: 1 })).toBeVisible();
  await page.goto('/#/admin/bookings');
  await expect(page.getByRole('alert')).toHaveText('Gate staff cannot open that page.');
});

test('a temple administrator does not see the roles page', async ({ page }) => {
  await signIn(page, STAFF.templeAdministrator);
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await page.goto('/#/admin/settings/roles');
  await expect(page.getByRole('alert')).toContainText('cannot open that page');
});

test('a new role and user, from the first sign-in to switching off', async ({ page }) => {
  const word = newWord();
  const roleName = `Office ${word}`;
  const person = { username: `tester${word}`, password: 'First@123' };

  await test.step('add a role that opens bookings and reports', async () => {
    await openAdmin(page, 'settings/roles', 'Roles');
    await page.getByRole('button', { name: 'Add role' }).click();
    const panel = page.getByRole('dialog', { name: 'Add role' });
    await panel.getByRole('textbox', { name: /^Name in Tamil/ }).fill(`அலுவலகம் ${word}`);
    await panel.getByRole('textbox', { name: /^Name in English/ }).fill(roleName);
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel.getByRole('alert')).toHaveText('Choose at least one page.');
    await panel.getByRole('checkbox', { name: 'Bookings' }).check();
    await panel.getByRole('checkbox', { name: 'Reports' }).check();
    await panel.getByRole('button', { name: 'Save' }).click();
    await closeMessage(page, 'Saved');
    await expect(rowWith(page, roleName)).toContainText('Bookings');
  });

  await test.step('add a user with a photo and this role', async () => {
    await page.goto('/#/admin/settings/users');
    await page.getByRole('button', { name: 'Add user' }).click();
    const panel = page.getByRole('dialog', { name: 'Add user' });
    await page.locator('#up').setInputFiles('public/images/gopuram.jpg');
    await panel.getByRole('textbox', { name: /^Name/ }).fill('Tess Office');
    await panel.getByRole('textbox', { name: /^Username/ }).fill('selvi');
    await page.locator('#uw').fill(person.password);
    await select(page, 'ur', roleName);
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel.getByRole('alert')).toContainText('Another user has this username');
    await panel.getByRole('textbox', { name: /^Username/ }).fill(person.username);
    await panel.getByRole('button', { name: 'Save' }).click();
    await closeMessage(page, 'Saved');
    const photo = rowWith(page, person.username).locator('img');
    await expect(photo).toHaveAttribute('src', /^\/uploads\//);
  });

  await test.step('a role in use cannot be removed', async () => {
    await page.goto('/#/admin/settings/roles');
    await rowWith(page, roleName).getByRole('button', { name: 'Remove' }).click();
    await agree(page, `Remove the role ${roleName}?`, 'Remove');
    await expect(page.getByRole('alert')).toContainText('A user has this role');
  });

  await test.step('the new user sees only the pages of the role', async () => {
    await page.getByLabel('Account').click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await signIn(page, person);
    await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reports' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Festivals' })).toHaveCount(0);
  });

  await test.step('the new user changes the password', async () => {
    await page.goto('/#/change-password');
    const change = async (current: string, next: string, again: string) => {
      await page.locator('#pw0').fill(current);
      await page.locator('#pw1').fill(next);
      await page.locator('#pw2').fill(again);
      await page.getByRole('button', { name: 'Save' }).click();
    };
    await change('wrong-one', 'Second@123', 'Second@123');
    await expect(page.getByRole('alert')).toHaveText('The current password is wrong.');
    await change(person.password, 'Second@123', 'Third@123');
    await expect(page.getByRole('alert')).toContainText('are not the same');
    await change(person.password, 'Second@123', 'Second@123');
    await closeMessage(page, 'Your password is changed');
    await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
    await signIn(page, person);
    await expect(page.getByRole('alert')).toHaveText('The username or password is wrong.');
    await signIn(page, { ...person, password: 'Second@123' });
    await expect(page.getByRole('heading', { name: 'Bookings', level: 1 })).toBeVisible();
  });

  await test.step('a user who is switched off cannot sign in', async () => {
    await openAdmin(page, 'settings/users', 'Users');
    await rowWith(page, person.username).getByRole('button', { name: 'Switch off' }).click();
    await agree(page, 'Switch off Tess Office?', 'Switch off');
    await expect(rowWith(page, person.username)).toHaveCount(0); // only active users are listed
    await signIn(page, { ...person, password: 'Second@123' });
    await expect(page.getByRole('alert')).toContainText('This account is switched off');
  });
});
