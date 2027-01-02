import type { Page } from '@playwright/test';

export async function pageFailures(page: Page): Promise<ReadonlyArray<string>> {
  const errors = await page.pageErrors();
  const messages = await page.consoleMessages();
  const spoken = messages.filter((message) => message.type() === 'error');
  return [errors.map(String), spoken.map((message) => message.text())].flat();
}
