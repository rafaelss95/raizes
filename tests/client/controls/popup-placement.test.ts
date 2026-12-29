import { expect, test } from 'vitest';
import {
  floatingListHeight,
  floatingPlacement,
  floatingWidth,
  maximumFloatingWidth,
} from '#source/client/controls/popup-placement';

const screen = { height: 800, width: 400 };

test('opens below the button when the list fits', () => {
  const button = { bottom: 140, left: 20, top: 100 };
  const popup = { height: 300, width: 200 };
  expect(floatingPlacement({ button, popup, screen })).toStrictEqual({
    left: 20,
    maximumHeight: null,
    top: 144,
  });
});

test('limits the height when the larger space is below', () => {
  const button = { bottom: 240, left: 390, top: 200 };
  const popup = { height: 900, width: 200 };
  expect(floatingPlacement({ button, popup, screen })).toStrictEqual({
    left: 192,
    maximumHeight: 548,
    top: 244,
  });
});

test('opens above the button when the larger space is there', () => {
  const button = { bottom: 740, left: 0, top: 700 };
  expect(floatingPlacement({ button, popup: { height: 300, width: 200 }, screen })).toStrictEqual({
    left: 8,
    maximumHeight: null,
    top: 396,
  });
  expect(floatingPlacement({ button, popup: { height: 900, width: 200 }, screen })).toStrictEqual({
    left: 8,
    maximumHeight: 688,
    top: 8,
  });
});

test.each([
  { buttonWidth: 150, isSearchable: true, screenWidth: 1000, width: 420 },
  { buttonWidth: 150, isSearchable: true, screenWidth: 390, width: 366 },
  { buttonWidth: 150.4, isSearchable: false, screenWidth: 1000, width: 150 },
])('gives a searchable list more width than its button', (sizes) => {
  expect(floatingWidth(sizes.buttonWidth, sizes.screenWidth, sizes.isSearchable)).toBe(sizes.width);
});

test.each([{ screenWidth: 390, width: 374 }])('keeps the list inside the screen', (sizes) => {
  expect(maximumFloatingWidth(sizes.screenWidth)).toBe(sizes.width);
});

test.each([
  { list: 244, other: 50, popup: 300 },
  { list: 80, other: 50, popup: 100 },
])('keeps the list tall enough to read', ({ list, other, popup }) => {
  expect(floatingListHeight(popup, other)).toBe(list);
});
