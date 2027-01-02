import type { Locator } from '@playwright/test';
import { expect } from '@playwright/test';

const HALF = 0.5;
const SMALLEST_SIDE_IN_PIXELS = 150;
const wholeWindow = { isInFront: true, isInside: true, isLarge: true } as const;

export async function expectInFront(opened: Locator): Promise<void> {
  await expect(opened).toBeVisible();
  await expect.poll(() => placeOf(opened)).toStrictEqual(wholeWindow);
}

function placeOf(opened: Locator): Promise<WindowPlace> {
  return opened.evaluate(
    (element, [smallest, half]) => {
      const { bottom, height, left, right, top, width } = element.getBoundingClientRect();
      const middle = document.elementFromPoint(left + width * half, top + height * half);
      return {
        isInFront: element.contains(middle),
        isInside: Math.min(left, top) >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1,
        isLarge: Math.min(height, width) >= smallest,
      };
    },
    [SMALLEST_SIDE_IN_PIXELS, HALF] as const,
  );
}

type WindowPlace = Record<keyof typeof wholeWindow, boolean>;
