import { expect, test } from '@playwright/test';
import { readButtonText } from '#source/client/texts/notifications-texts';
import { openScreen } from '#tests/screens/screen-visit';

const READ_WEIGHT = '400';
const UNREAD_WEIGHT = '600';

test('writes the title of unread news in bold, and of read news in the usual weight', async ({
  page,
}) => {
  await openScreen(page, '?notifications');
  const rows = page.getByRole('dialog').getByRole('listitem');
  for (const { button, weight } of [
    { button: readButtonText(false, ''), weight: UNREAD_WEIGHT },
    { button: readButtonText(true, ''), weight: READ_WEIGHT },
  ]) {
    const row = rows.filter({ has: page.getByRole('button', { name: button }) }).first();
    await expect(row.getByRole('button').first()).toHaveCSS('font-weight', weight);
  }
});
