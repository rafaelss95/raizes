import { expect, test } from 'vitest';
import { pagePlaces, tilePage } from '#source/client/scenes/book-preview/page-places';

const area = { height: 200, width: 358, x: 0, y: 0 };
const groups = [
  { count: 3, labelWidth: 136 },
  { count: 2, labelWidth: 62 },
  { count: 2, labelWidth: 62 },
  { count: 2, labelWidth: 62 },
  { count: 1, labelWidth: 62 },
];

test('keeps every page inside the desk, in order', () => {
  for (const count of [1, 2, 3, 5]) {
    const { pages } = pagePlaces(groups.slice(0, count), area);
    for (const { scale, x, y } of pages) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + tilePage.width * scale).toBeLessThanOrEqual(area.width);
      expect(y + tilePage.height * scale).toBeLessThanOrEqual(area.height);
    }
    const order = pages.map(({ x, y }) => y * area.width + x);
    expect(order).toStrictEqual(order.toSorted((one, other) => one - other));
  }
});

test('puts one label under the middle of the pages of each part', () => {
  const { labels, pages } = pagePlaces(groups, area);
  expect(labels).toHaveLength(groups.length);
  let start = 0;
  for (const [index, { count }] of groups.entries()) {
    const own = pages.slice(start, start + count);
    start += count;
    const label = labels[index];
    expect(new Set(own.map(({ y }) => y)).size).toBe(1);
    expect(label?.x).toBeGreaterThan(Number(own.at(0)?.x));
    expect(label?.y).toBeGreaterThan(Number(own.at(0)?.y));
  }
});

test('draws larger pages when fewer are left', () => {
  const [many] = pagePlaces(groups, area).pages;
  const [few] = pagePlaces(groups.slice(0, 1), area).pages;
  expect(few?.scale).toBeGreaterThan(Number(many?.scale));
});

test('draws nothing on a desk without size', () => {
  const [place] = pagePlaces(groups, { ...area, height: 0, width: 0 }).pages;
  expect(place?.scale).toBe(0);
});
