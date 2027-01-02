import { expect, test } from '@playwright/test';
import { ViewId } from '#source/client/app/view-state';
import { shiftOf, watchShifts } from '#tests/screens/screen-shift';
import { openScreen } from '#tests/screens/screen-visit';

const LARGEST_SHIFT = 0.1;

for (const view of Object.values(ViewId)) {
  test(`keeps the view ${view} steady while it loads`, async ({ page }) => {
    await watchShifts(page);
    await openScreen(page, `?view=${view}`);
    expect(await shiftOf(page)).toBeLessThan(LARGEST_SHIFT);
  });
}
