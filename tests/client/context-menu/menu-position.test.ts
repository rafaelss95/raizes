import { expect, test } from 'vitest';
import { menuPosition } from '#source/client/context-menu/menu-position';
import { placeAt } from '#tests/client/scenes/fakes/place';

const corner = { left: 60, top: 90 };
const menu = { height: 200, width: 150 };
const screen = { height: 600, width: 400 };

test.each([
  {
    left: 100,
    name: 'beside the point',
    place: { left: '100px', top: '100px', transformOrigin: '0px 0px' },
    top: 100,
  },
  {
    left: 380,
    name: 'on the left near the right edge',
    place: { left: '230px', top: '100px', transformOrigin: '150px 0px' },
    top: 100,
  },
  {
    left: 100,
    name: 'above near the bottom',
    place: { left: '100px', top: '350px', transformOrigin: '0px 200px' },
    top: 550,
  },
])('opens the menu $name', ({ left, place, top }) => {
  expect(menuPosition(placeAt(left, top), menu, screen)).toStrictEqual(place);
});

test('keeps a margin on a screen smaller than the menu', () => {
  const place = menuPosition(placeAt(corner.left, corner.top), menu, { height: 180, width: 140 });
  expect(place).toStrictEqual({ left: '10px', top: '10px', transformOrigin: '50px 80px' });
});
