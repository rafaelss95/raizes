import { expect, test } from 'vitest';
import { spacedRows, stackedLength } from '#source/client/scenes/print-tree/row-spacing';

const pair = [
  { gap: 2, key: 'one', width: 10 },
  { gap: 2, key: 'other', width: 10 },
];

test('keeps the width of each item and the space between them', () => {
  expect(stackedLength(pair)).toBe(12);
  expect(stackedLength([])).toBe(0);
});

test('brings a child under its parent without covering its neighbor', () => {
  const places = spacedRows(
    [
      { high: 100, items: [{ gap: 2, key: 'parent', width: 10 }], low: 50 },
      { high: 100, items: pair, low: 0 },
    ],
    [
      { from: 'one', fromOffset: 0, to: 'parent', toOffset: 0, weight: 1 },
      { from: 'other', fromOffset: 0, to: 'parent', toOffset: 0, weight: 1 },
    ],
  );
  expect(places.get('parent')).toBeCloseTo(50, 0);
  expect(places.get('one')).toBeCloseTo(44, 0);
  expect(places.get('other')).toBeCloseTo(56, 0);
});

test('lets a round row turn to where it is wanted', () => {
  const places = spacedRows(
    [
      { high: 0, items: [{ gap: 0, key: 'parent', width: 1 }], low: 0 },
      { high: 3, isRound: true, items: pair, low: 0 },
    ],
    [{ from: 'one', fromOffset: 0, to: 'parent', toOffset: -40, weight: 1 }],
  );
  expect(places.get('one')).toBeLessThan(0);
});
