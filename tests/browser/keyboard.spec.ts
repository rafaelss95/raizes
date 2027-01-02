import { expect, test } from '@playwright/test';
import { escapeWindows } from '#tests/screens/escape-windows';
import { pressable } from '#tests/screens/scene-steps';
import { openScreen } from '#tests/screens/screen-visit';

const FOUND_COUNT = 4;
const PRESS_COUNT = 12;

test.skip(({ isMobile }) => isMobile, 'The phone has no keyboard');

for (const name of escapeWindows) {
  test(`closes ${name} with the escape key`, async ({ page }) => {
    await openScreen(page, `?${name}`);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).not.toHaveURL(new RegExp(`[?&]${name}`, 'u'));
  });
}

test('searches and opens a person without the mouse', async ({ page }) => {
  await openScreen(page, '');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('heitor');
  await expect(page.getByRole('option')).toHaveCount(FOUND_COUNT);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { selected: true })).toHaveText(/Heitor do Vale/u);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/person=line8/u);
});

test('keeps the focus inside an open window', async ({ page }) => {
  await openScreen(page, '?appearance');
  for (let press = 0; press < PRESS_COUNT; press += 1) {
    await page.keyboard.press('Tab');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('main').locator(':focus')).toHaveCount(0);
  }
});

test('gives the focus back to the button that opened the window', async ({ page }) => {
  await openScreen(page, '');
  const opener = page.getByRole('button', { name: /^Notificações/u });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('opens the card in focus with the enter key', async ({ page }) => {
  await openScreen(page, '');
  await page.getByRole('button', { name: /^Davi Lago, Pai/u }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/person=line2/u);
});

test('moves through a select list with the arrows', async ({ page }) => {
  await openScreen(page, '?suggestion');
  const field = pressable(page, /^Seu nome/u);
  await field.focus();
  await page.keyboard.press('ArrowDown');
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
});
