import type { Page } from 'playwright-core';
import type { SpeedRound } from '#source/checks/speed-rules';

const OPENING_IN_MILLISECONDS = 3000;
const PAUSE_IN_MILLISECONDS = 1000;
const dragMotion = {
  drift: 120,
  fingers: [0],
  frameCount: 60,
  middle: { left: 220, top: 500 },
  spread: 0,
  turn: 8,
};
const pinchMotion = { ...dragMotion, drift: 0, fingers: [-1, 1], spread: 60, turn: 10 };

export async function measuredRound(page: Page): Promise<SpeedRound> {
  await page.waitForSelector('.card');
  await page.waitForTimeout(OPENING_IN_MILLISECONDS);
  const open = await longestFrameAfter(page, 'limbs-button');
  await page.waitForTimeout(OPENING_IN_MILLISECONDS);
  const parts = await page.evaluate(
    () =>
      document.querySelectorAll('.world *').length /
      document.querySelectorAll('.world .card').length,
  );
  const drag = await frameWhileMoving(page, dragMotion);
  await page.waitForTimeout(PAUSE_IN_MILLISECONDS);
  const pinch = await frameWhileMoving(page, pinchMotion);
  await page.waitForTimeout(PAUSE_IN_MILLISECONDS);
  const theme = await longestFrameAfter(page, await otherThemeButton(page));
  return { drag, open, parts, pinch, theme };
}

function frameWhileMoving(page: Page, motion: Motion): Promise<number> {
  return page.evaluate(async ({ drift, fingers, frameCount, middle, spread, turn }) => {
    const viewport = document.querySelector<HTMLElement>('[data-element="viewport"]');
    if (viewport == null) {
      throw new TypeError('The tree is not on the page.');
    }
    viewport.setPointerCapture = (): void => undefined;
    const touch = (type: string, step: number): void => {
      const wave = Math.sin(step / turn);
      for (const [index, side] of fingers.entries()) {
        viewport.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            clientX:
              middle.left + drift * wave + side * (spread + (spread / fingers.length) * wave),
            clientY: middle.top + drift * wave,
            isPrimary: index === 0,
            pointerId: index + 1,
            pointerType: 'touch',
          }),
        );
      }
    };
    touch('pointerdown', 0);
    const start = performance.now();
    for (let step = 1; step <= frameCount; step += 1) {
      touch('pointermove', step);
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
    const end = performance.now();
    touch('pointerup', frameCount);
    return (end - start) / frameCount;
  }, motion);
}

function longestFrameAfter(page: Page, buttonId: string): Promise<number> {
  return page.evaluate(
    async ([id, duration]) => {
      const start = performance.now();
      document.querySelector<HTMLElement>(`[data-element="${id}"]`)?.click();
      let last = start;
      let longest = 0;
      while (last - start < duration) {
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
        });
        const now = performance.now();
        longest = Math.max(longest, now - last);
        last = now;
      }
      return longest;
    },
    [buttonId, PAUSE_IN_MILLISECONDS] as const,
  );
}

function otherThemeButton(page: Page): Promise<string> {
  return page.evaluate(() =>
    document.documentElement.dataset.theme === 'dark' ? 'theme-light' : 'theme-dark',
  );
}

type Motion = {
  drift: number;
  fingers: ReadonlyArray<number>;
  frameCount: number;
  middle: ScreenPlace;
  spread: number;
  turn: number;
};

type ScreenPlace = { left: number; top: number };
