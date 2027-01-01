import {
  choose,
  agree,
  closeMessage,
  expect,
  newWord,
  openAdmin,
  pickMoment,
  rowWith,
  select,
  test,
} from './support/steps';

const DAY = '29 December, Tuesday';

test('a new festival, from its picture to an emergency stop', async ({ page }) => {
  test.slow(); // one long story, because each part needs the one before
  const word = newWord();
  const pictureName = `Lamp ${word}`;
  const festivalName = `Test festival ${word}`;
  const slots = page.locator('.slotcard');

  await test.step('add a picture', async () => {
    await openAdmin(page, 'pictures', 'Pictures');
    await page.getByRole('button', { name: 'Add picture' }).click();
    const panel = page.getByRole('dialog', { name: 'Add picture' });
    await page.locator('#pi').setInputFiles({
      name: 'not-a-picture.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello'),
    });
    await expect(panel.getByRole('alert')).toContainText('This file cannot be used');
    await page.locator('#pi').setInputFiles('public/images/gopuram.jpg');
    await panel.getByRole('textbox', { name: /^Name in Tamil/ }).fill(`விளக்கு ${word}`);
    await panel.getByRole('textbox', { name: /^Name in English/ }).fill(pictureName);
    await panel.getByRole('button', { name: 'Save' }).click();
    await closeMessage(page, 'Saved');
    await expect(page.getByRole('heading', { name: pictureName })).toBeVisible();
  });

  await test.step('add a festival with this picture', async () => {
    await page.goto('/#/admin/festivals');
    await page.getByRole('button', { name: 'Add festival' }).click();
    const panel = page.getByRole('dialog', { name: 'Add festival' });
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel.getByRole('alert')).toContainText('Fill in every required field');

    await panel.getByRole('textbox', { name: /^Name in Tamil/ }).fill(`சோதனை ${word}`);
    await panel.getByRole('textbox', { name: /^Name in English/ }).fill(festivalName);
    await choose(panel.getByRole('radio', { name: pictureName }));
    await panel.getByRole('checkbox', { name: 'Shown on the website' }).check();
    if (!(await page.locator('#da0').isVisible()))
      await panel.getByRole('button', { name: 'Add date' }).click();
    await pickMoment(page, 'da0', { day: DAY });
    await pickMoment(page, 'cl0', { day: '28 December, Monday', time: ['6', '00', 'PM'] });
    await panel.getByRole('checkbox', { name: 'Booking open' }).check();
    await panel.getByRole('button', { name: 'Save' }).click();
    await closeMessage(page, 'Saved');
    await expect(rowWith(page, festivalName)).toBeVisible();
  });

  await test.step('a picture in use has no remove button', async () => {
    await page.goto('/#/admin/pictures');
    const card = page.getByRole('listitem').filter({ hasText: pictureName });
    await expect(card).toContainText(`Used by: ${festivalName}`);
    await expect(card.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
  });

  await test.step('add a slot, and refuse a second one at the same time', async () => {
    await page.goto('/#/admin/slots');
    await select(page, 'sf', festivalName);
    const addSlot = async () => {
      await page.getByRole('button', { name: 'Add slot' }).click();
      await pickMoment(page, 's1', { time: ['6', '00', 'AM'] });
      await pickMoment(page, 's2', { time: ['8', '00', 'AM'] });
      await page.locator('#s3').fill('50');
      await page.locator('#s4').fill('10');
      await panel.getByRole('button', { name: 'Save' }).click();
    };
    const panel = page.getByRole('dialog', { name: 'Add slot' });
    await addSlot();
    await closeMessage(page, 'Saved');
    await expect(slots).toHaveCount(1);
    await expect(slots).toContainText('6 AM – 8 AM');
    await addSlot();
    await expect(panel.getByRole('alert')).toContainText('Another slot already covers this time');
    await panel.getByRole('button', { name: 'Close' }).last().click();
  });

  await test.step('close and open the slot and the day', async () => {
    await slots.getByRole('button', { name: 'Close' }).click();
    await agree(page, 'Close the 6 AM slot?', 'Close');
    await expect(slots).toContainText('Closed');
    await slots.getByRole('button', { name: 'Reopen' }).click();
    await expect(slots).toContainText('Open');
    await page.getByRole('button', { name: 'Close booking' }).click();
    await agree(page, 'Close bookings for 29 Dec?', 'Close');
    await page.getByRole('button', { name: 'Open booking' }).click();
    await expect(page.getByRole('button', { name: 'Close booking' })).toBeVisible();
  });

  await test.step('visitors can book the new festival', async () => {
    await page.goto('/#/book');
    await choose(page.getByRole('radio', { name: festivalName }));
    await choose(page.getByRole('radio', { name: /^29 December/ }));
    await expect(page.getByRole('radio', { name: '6 AM – 8 AM' })).toBeEnabled();
  });

  await test.step('stop all booking and tell the visitors', async () => {
    const notice = `Booking has stopped ${word}`;
    await page.goto('/#/admin/slots');
    await select(page, 'sf', festivalName);
    await page.getByRole('button', { name: 'Emergency stop' }).click();
    const panel = page.getByRole('dialog', { name: 'Emergency stop' });
    await panel.getByRole('textbox', { name: /^Text in English/ }).fill(notice);
    await panel.getByRole('button', { name: 'Emergency stop' }).click();
    await expect(page.getByRole('button', { name: 'Open booking' })).toBeVisible();
    await expect(panel).toBeHidden();

    const visitor = await page.context().browser()!.newPage();
    await visitor.addInitScript(() => localStorage.setItem('temple-lang', 'en'));
    await visitor.goto(page.url().split('#')[0]);
    await expect(visitor.getByText(notice).first()).toBeVisible();
    await visitor.close();

    // Hidden again, so the other tests see the usual website.
    await page.goto('/#/admin/notices');
    const line = page.getByRole('listitem').filter({ hasText: notice });
    await line.getByRole('button', { name: 'Hide' }).click();
    await agree(page, 'Hide this announcement?', 'Hide');
    await expect(line).toHaveCount(0);
  });
});
