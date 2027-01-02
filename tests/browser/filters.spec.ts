import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { TraitKind } from '#source/client/family/person-traits';
import { traitLabels } from '#source/client/texts/trait-texts';
import { pressable } from '#tests/screens/scene-steps';
import { openScreen, prepareVisit, settledScreen, watchTimers } from '#tests/screens/screen-visit';

const LATE_PARTS_IN_MILLISECONDS = 1000;
const latePieces = [
  {
    arrival: (page: Page): Promise<void> => drawer(page).waitFor(),
    name: 'the letters',
    pattern: /\.woff2/u,
  },
  {
    arrival: (page: Page): Promise<void> => card(page).waitFor(),
    name: 'the filters',
    pattern: /\/assets\/drawn-filters/u,
  },
] as const;

test('keeps a list open while the rest of the page arrives', async ({ page }) => {
  await prepareVisit(page);
  await watchTimers(page);
  const list = pressable(page, new RegExp(`^${traitLabels[TraitKind.SURNAMES]}`, 'u'));
  await holdUntil(page, /\/assets\/notifications-window/u, () =>
    expect(list).toHaveAttribute('aria-expanded', 'true'),
  );
  await page.goto('/');
  await pressable(page, /^Filtros/u).click();
  await list.click();
  await settledScreen(page, LATE_PARTS_IN_MILLISECONDS);
  await expect(list).toHaveAttribute('aria-expanded', 'true');
});

for (const { arrival, name, pattern } of latePieces) {
  test(`frames the tree above the filters of the address when ${name} arrive late`, async ({
    page,
  }) => {
    await openScreen(page, '');
    await pressable(page, /^Filtros/u).click();
    await settledScreen(page);
    const wanted = await placeOf(card(page));
    await holdUntil(page, pattern, () => arrival(page));
    await openScreen(page, '?filters');
    await expect.poll(() => placeOf(card(page))).toStrictEqual(wanted);
  });
}

function card(page: Page): Locator {
  return page.getByRole('button', { name: /^Davi Lago, Pai/u });
}

function drawer(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Filtros' });
}

async function holdUntil(page: Page, pattern: RegExp, arrival: () => Promise<void>): Promise<void> {
  await page.route(pattern, async (route) => {
    await arrival();
    await route.continue();
  });
}

async function placeOf(element: Locator): Promise<Place> {
  const { x, y } = (await element.boundingBox()) ?? { x: 0, y: 0 };
  return { x: Math.round(x), y: Math.round(y) };
}

type Place = { x: number; y: number };
