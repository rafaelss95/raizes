import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import type { TouchPoint } from '#tests/screens/touch';
import { openScreen } from '#tests/screens/screen-visit';
import { hold, pinch, swipe } from '#tests/screens/touch';

const CLOSER = 1.2;
const CORNER_IN_PIXELS = 8;
const HALF = 0.5;
const SHORTEST_DRAG_IN_PIXELS = 50;
const SHORTEST_SCROLL_IN_PIXELS = 100;
const treePoint = { x: 200, y: 420 } as const;

test.skip(
  ({ browserName, isMobile }) => !isMobile || browserName !== 'chromium',
  'Only the phone of Chromium takes the fingers of a test',
);

test('opens the sheet of the person under the finger', async ({ page }) => {
  await openScreen(page, '');
  await card(page).tap();
  await expect(page).toHaveURL(/person=line2/u);
});

test('moves the tree with one finger and opens nobody', async ({ page }) => {
  await openScreen(page, '');
  const before = await topOf(card(page));
  await swipe(page, treePoint, { x: 260, y: 520 });
  await expect.poll(() => topOf(card(page))).toBeGreaterThan(before + SHORTEST_DRAG_IN_PIXELS);
  await expect(page).not.toHaveURL(/person=/u);
});

test('brings the tree closer and farther with two fingers', async ({ page }) => {
  await openScreen(page, '');
  const width = await widthOf(card(page));
  await pinch(page, treePoint, { from: 40, to: 90 });
  await expect.poll(() => widthOf(card(page))).toBeGreaterThan(width * CLOSER);
  await pinch(page, treePoint, { from: 90, to: 30 });
  await expect.poll(() => widthOf(card(page))).toBeLessThan(width * CLOSER);
});

test('opens the menu of a card after a long press', async ({ page }) => {
  await openScreen(page, '');
  const { height, width, x, y } = await boxOf(card(page));
  const release = await hold(page, { x: x + width * HALF, y: y + height * HALF });
  await expect(page.getByRole('menu', { name: 'Davi Lago' })).toBeVisible({ timeout: 2000 });
  await release();
  await expect(page.getByRole('menu', { name: 'Davi Lago' })).toBeVisible();
});

test('opens the photo under the finger and changes it only on the camera', async ({ page }) => {
  await openScreen(page, '?person=line4');
  const photo = page.getByRole('button', { name: /^Ver a foto de/u });
  const { height, width, x, y } = await boxOf(photo);
  const chooser = page.waitForEvent('filechooser');
  await page.touchscreen.tap(x + width - CORNER_IN_PIXELS, y + height - CORNER_IN_PIXELS);
  await chooser;
  await expect(page).not.toHaveURL(/photo/u);
  await photo.tap();
  await expect(page).toHaveURL(/photo=line4/u);
});

for (const [address, label] of [
  ['?people', /^Alma do Outeiro/u],
  ['?archive', /^Batismo na igreja/u],
  ['?questions', /^Quem eram os pais de Davi Pomar/u],
  ['?notifications', /^Batismo encontrado/u],
  ['?stories', /^Inventário na comarca/u],
] as const) {
  test(`scrolls the list of ${address} with the finger`, async ({ page }) => {
    await openScreen(page, address);
    const item = page.getByRole('dialog').getByRole('button', { name: label }).first();
    const before = await topOf(item);
    await swipe(page, { x: 195, y: 640 }, { x: 195, y: 440 });
    await expect.poll(() => topOf(item)).toBeLessThan(before - SHORTEST_SCROLL_IN_PIXELS);
  });
}

test('keeps the tree still while a window is open', async ({ page }) => {
  await openScreen(page, '?appearance');
  const before = await placeOf(card(page));
  await swipe(page, { x: 200, y: 200 }, { x: 260, y: 300 });
  expect(await placeOf(card(page))).toStrictEqual(before);
});

async function boxOf(locator: Locator): Promise<TouchBox> {
  const box = await locator.boundingBox();
  if (box == null) {
    throw new TypeError('The element is not on the screen.');
  }
  return box;
}

function card(page: Page): Locator {
  return page.getByRole('button', { includeHidden: true, name: /^Davi Lago, Pai/u });
}

async function placeOf(locator: Locator): Promise<TouchPoint> {
  const { x, y } = await boxOf(locator);
  return { x: Math.round(x), y: Math.round(y) };
}

async function topOf(locator: Locator): Promise<number> {
  const { y } = await boxOf(locator);
  return y;
}

async function widthOf(locator: Locator): Promise<number> {
  const { width } = await boxOf(locator);
  return width;
}

type BoxSize = { height: number; width: number };

type TouchBox = BoxSize & TouchPoint;
