import { expect, test } from '@playwright/test';
import { escapeWindows } from '#tests/screens/escape-windows';
import { openScreen } from '#tests/screens/screen-visit';
import { expectInFront } from '#tests/screens/window-place';

const BOTH = 2;

for (const address of escapeWindows) {
  test(`shows the window ${address} in front after its motion`, async ({ page }) => {
    await openScreen(page, `?${address}`);
    await expectInFront(page.getByRole('dialog').last());
  });
}

for (const [below, above] of [
  ['stories', 'document=doc-01'],
  ['origins', 'document=doc-01'],
  ['archive', 'suggestion'],
] as const) {
  test(`shows ${above} in front of ${below}`, async ({ page }) => {
    await openScreen(page, `?${above}`);
    const title = page.getByRole('dialog').getByRole('heading').first();
    const name = await title.textContent();
    await openScreen(page, `?${below}&${above}`);
    await expect(page.getByRole('dialog')).toHaveCount(BOTH);
    await expectInFront(page.getByRole('dialog', { name: name ?? '' }));
  });
}
