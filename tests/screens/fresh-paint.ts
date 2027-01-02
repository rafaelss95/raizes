import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const STILL_STYLE_FILE = 'tests/screens/still-picture.css';

export async function keepPaintFresh(page: Page): Promise<void> {
  const stillStyle = readFileSync(STILL_STYLE_FILE, 'utf8');
  await page.addInitScript((style) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(style);
    document.adoptedStyleSheets.push(sheet);
  }, stillStyle);
}
