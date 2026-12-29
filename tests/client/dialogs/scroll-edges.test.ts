import { expect, test } from 'vitest';
import {
  isPastEdge,
  isScrollable,
  scrollAxis,
  ScrollAxis,
} from '#source/client/dialogs/scroll-edges';

const area = { contentSize: 500, position: 100, visibleSize: 200 };

test.each([
  { distance: -10, isPast: false, position: 100 },
  { distance: 10, isPast: false, position: 100 },
  { distance: -10, isPast: true, position: 0 },
  { distance: 10, isPast: false, position: 0 },
  { distance: 10, isPast: true, position: 299.5 },
])('stops a scroll that goes past the start or the end', ({ distance, isPast, position }) => {
  expect(isPastEdge(distance, { ...area, position })).toBe(isPast);
});

test('scrolls only an area with more content than room', () => {
  expect(isScrollable('auto', area)).toBe(true);
  expect(isScrollable('scroll', area)).toBe(true);
  expect(isScrollable('hidden', area)).toBe(false);
  expect(isScrollable('auto', { ...area, contentSize: 201 })).toBe(false);
});

test('follows the longer direction of a gesture', () => {
  expect(scrollAxis({ horizontal: 5, vertical: -20 })).toBe(ScrollAxis.VERTICAL);
  expect(scrollAxis({ horizontal: -20, vertical: 5 })).toBe(ScrollAxis.HORIZONTAL);
});
