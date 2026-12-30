import { expect, test } from 'vitest';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { pagePlaces } from '#source/client/scenes/book-preview/page-places';

const area = { height: 240, width: 358, x: 0, y: 0 };

test('keeps every page inside the desk, in order', () => {
  for (const count of [1, 3, 5, 8, 10]) {
    const places = pagePlaces(count, area);
    expect(places).toHaveLength(count);
    for (const { scale, x, y } of places) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + bookPage.width * scale).toBeLessThanOrEqual(area.width);
      expect(y + bookPage.height * scale).toBeLessThanOrEqual(area.height);
    }
    const order = places.map(({ x, y }) => y * area.width + x);
    expect(order).toStrictEqual(order.toSorted((one, other) => one - other));
  }
});

test('draws larger pages when fewer are left', () => {
  const [many] = pagePlaces(10, area);
  const [few] = pagePlaces(3, area);
  expect(few?.scale).toBeGreaterThan(Number(many?.scale));
});

test('draws nothing on a desk without size', () => {
  const [place] = pagePlaces(4, { ...area, height: 0, width: 0 });
  expect(place?.scale).toBe(0);
});
