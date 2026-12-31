import { afterEach, expect, test, vi } from 'vitest';
import { inRem, measureTextScale, textScale } from '#source/client/page/text-scale';

const HALF_REM_IN_PIXELS = 8;
const LARGER_SCALE = 1.25;

function measureRootOf(fontSize: string): void {
  vi.stubGlobal('document', { documentElement: {} });
  vi.stubGlobal('getComputedStyle', () => ({ fontSize }));
  measureTextScale();
}

afterEach(() => {
  measureRootOf('16px');
  vi.unstubAllGlobals();
});

test('writes a length of the drawing in rem', () => {
  expect(inRem(HALF_REM_IN_PIXELS)).toBe('0.5rem');
});

test('measures how much larger the text of the page is', () => {
  measureRootOf('20px');
  expect(textScale()).toBe(LARGER_SCALE);
});

test('keeps the usual size when the page has none', () => {
  measureRootOf('');
  expect(textScale()).toBe(1);
});
