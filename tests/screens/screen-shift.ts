import type { Page } from '@playwright/test';

export function shiftOf(page: Page): Promise<number> {
  return page.evaluate<number>('layoutShift.sum');
}

export async function watchShifts(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const layoutShift = { sum: 0 };
    Object.assign(globalThis, { layoutShift });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        layoutShift.sum += 'value' in entry ? Number(entry.value) : 0;
      }
    }).observe({ buffered: true, type: 'layout-shift' });
  });
}
