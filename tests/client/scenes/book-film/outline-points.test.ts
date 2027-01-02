import { expect, test } from 'vitest';
import { outlinePoints } from '#source/client/scenes/book-film/outline-points';

test('follows lines and curves from the last point', () =>
  expect(outlinePoints('M10 20l5-5c1 1 2 .5 4 0-1-1-2-2-3-3')).toStrictEqual([
    { x: 10, y: 20 },
    { x: 15, y: 15 },
    { x: 16, y: 16 },
    { x: 17, y: 15.5 },
    { x: 19, y: 15 },
    { x: 18, y: 14 },
    { x: 17, y: 13 },
    { x: 16, y: 12 },
  ]));

test('returns to the start of each piece when the piece closes', () =>
  expect(outlinePoints('M10 10l5 5zm1 1l2 2zM1 1l1 1z')).toStrictEqual([
    { x: 10, y: 10 },
    { x: 15, y: 15 },
    { x: 11, y: 11 },
    { x: 13, y: 13 },
    { x: 1, y: 1 },
    { x: 2, y: 2 },
  ]));
