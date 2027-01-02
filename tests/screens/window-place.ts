import type { Locator } from '@playwright/test';
import { expect } from '@playwright/test';

const HALF = 0.5;
const SMALLEST_SIDE_IN_PIXELS = 150;
const wholeWindow = { isInFront: true, isInside: true, isLarge: true } as const;

export async function expectInFront(opened: Locator): Promise<void> {
  await expect(opened).toBeVisible();
  await expect.poll(() => placeOf(opened)).toStrictEqual(wholeWindow);
}

export async function expectNothingAboveList(opened: Locator, rounding: number): Promise<void> {
  await expect(opened).toBeVisible();
  await expect.poll(() => isListUnderHead(opened, rounding)).toBe(true);
}

function isListUnderHead(opened: Locator, rounding: number): Promise<boolean> {
  return opened.evaluate(
    (element, [raised, half]) => {
      const list = element.querySelector<HTMLElement>('[data-part="window-body"]');
      let head = list?.previousElementSibling;
      while (head?.clientHeight === 0) {
        head = head.previousElementSibling;
      }
      if (list == null || head == null) {
        return true;
      }
      list.style.marginTop = `${-raised}px`;
      const { bottom, left, width } = head.getBoundingClientRect();
      const seen = document.elementFromPoint(left + width * half, bottom - raised * half);
      list.style.removeProperty('margin-top');
      return head.contains(seen) && getComputedStyle(head).backgroundColor !== 'rgba(0, 0, 0, 0)';
    },
    [rounding, HALF] as const,
  );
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
