import { expect, test } from 'vitest';
import { pointMenuPlace } from '#source/client/design-system/point-menu-place';
import { placeAt } from '#tests/client/scenes/fakes/place';

const corner = { left: 60, top: 90 };
const MARGIN_IN_PIXELS = 10;
const menu = { height: 200, width: 150 };
const screen = { height: 600, width: 400 };

test.each([
  {
    left: 100,
    name: 'beside the point',
    place: { left: 100, origin: placeAt(0, 0), top: 100 },
    top: 100,
  },
  {
    left: 380,
    name: 'on the left near the right edge',
    place: { left: 230, origin: placeAt(menu.width, 0), top: 100 },
    top: 100,
  },
  {
    left: 100,
    name: 'above near the bottom',
    place: { left: 100, origin: placeAt(0, menu.height), top: 350 },
    top: 550,
  },
])('opens the menu $name', ({ left, place, top }) =>
  expect(pointMenuPlace(placeAt(left, top), menu, screen)).toStrictEqual(place),
);

test('keeps a margin on a screen smaller than the menu', () => {
  const place = pointMenuPlace(placeAt(corner.left, corner.top), menu, { height: 180, width: 140 });
  expect(place).toStrictEqual({
    left: MARGIN_IN_PIXELS,
    origin: placeAt(corner.left - MARGIN_IN_PIXELS, corner.top - MARGIN_IN_PIXELS),
    top: MARGIN_IN_PIXELS,
  });
});
