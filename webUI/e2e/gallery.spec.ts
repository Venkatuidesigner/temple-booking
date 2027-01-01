import { closeMessage, expect, newWord, openAdmin, test } from './support/steps';

test('photos added by the office open one after the other', async ({ page }) => {
  const word = newWord();
  const names = [`Tower ${word}`, `Hall ${word}`];
  await openAdmin(page, 'pictures', 'Pictures');
  for (const name of names) {
    await page.getByRole('button', { name: 'Add picture' }).click();
    const panel = page.getByRole('dialog', { name: 'Add picture' });
    await page.locator('#pi').setInputFiles('public/images/gopuram.jpg');
    await panel.getByRole('textbox', { name: /^Name in Tamil/ }).fill(`படம் ${name}`);
    await panel.getByRole('textbox', { name: /^Name in English/ }).fill(name);
    await panel.getByRole('checkbox', { name: 'Show in photo gallery' }).check();
    await panel.getByRole('button', { name: 'Save' }).click();
    await closeMessage(page, 'Saved');
  }

  await page.goto('/#/gallery');
  await page.getByRole('button', { name: `Open photo: ${names[0]}` }).click();
  const viewer = page.getByRole('dialog', { name: 'Photos of the temple' });
  await expect(viewer.getByRole('img', { name: names[0] })).toBeVisible();
  await viewer.getByRole('button', { name: 'Next photo' }).click();
  await expect(viewer.getByRole('img', { name: names[1] })).toBeVisible();
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toBeHidden();

  // A picture that no festival uses can be removed again.
  await page.goto('/#/admin/pictures');
  for (const name of names) {
    await page.getByRole('button', { name: `Remove: ${name}` }).click();
    const question = page.getByRole('dialog').filter({ hasText: 'Remove this picture?' });
    await question.getByRole('button', { name: 'Remove' }).click();
    await closeMessage(page, 'The picture is removed');
    await expect(page.getByRole('heading', { name })).toHaveCount(0);
  }
});
