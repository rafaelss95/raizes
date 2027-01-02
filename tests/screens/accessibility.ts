import type { Locator, Page } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { createRequire } from 'node:module';

const settings = {
  rules: { 'label-content-name-mismatch': { enabled: false } },
  runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
} as const;
const CHANGING_ADDRESS_PATTERN = /(?<start>blob:\S+\/|token(?:=|%3D))[\w-]+/gu;
const WINDOW_SELECTOR = '[role="dialog"], dialog[open]';
const AXE_FILE = createRequire(import.meta.url).resolve('axe-core');

export async function readScreen(page: Page, colorScheme: string | null): Promise<string> {
  const opened = await page.getByRole('dialog').all();
  const shownPlaces = opened.length === 0 ? [page.getByRole('document')] : opened;
  const problems = `accessibility problems:\n${await accessibilityProblems(page, opened.length)}\n`;
  return colorScheme === 'dark' ? problems : `${problems}\n${await spokenText(shownPlaces)}`;
}

async function accessibilityProblems(page: Page, openCount: number): Promise<string> {
  await page.addScriptTag({ path: AXE_FILE });
  const place = openCount === 0 ? 'document' : JSON.stringify(WINDOW_SELECTOR);
  const { violations } = await page.evaluate<AxeResults>(
    `axe.run(${place}, ${JSON.stringify(settings)})`,
  );
  return violations
    .map(({ id, nodes }) => `${id}: ${String(nodes.length)}`)
    .toSorted()
    .join('\n');
}

async function spokenText(places: ReadonlyArray<Locator>): Promise<string> {
  const texts = await Promise.all(places.map((place) => place.ariaSnapshot()));
  return texts.join('\n').replaceAll(CHANGING_ADDRESS_PATTERN, '$<start>…');
}
