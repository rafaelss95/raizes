import { expect, test } from 'vitest';
import type { PhotoCrop } from '#source/client/photos/photo-crop';
import {
  centeredCrop,
  cropArea,
  cropStyle,
  LARGEST_ZOOM,
  movedCrop,
  zoomedCrop,
} from '#source/client/photos/photo-crop';
import { placeAt } from '#tests/client/scenes/fakes/place';

const CLOSE_ZOOM = 2;
const FAR = 9;
const QUARTER = 0.25;
const size = { height: 1000, width: 2000 };
const middle = centeredCrop(size);

function areaText(crop: PhotoCrop): string {
  const area = cropArea(crop, size);
  return [area.x, area.y, area.side].join(' ');
}

test('starts with the largest square in the middle', () => {
  expect(areaText(middle)).toBe('500 0 1000');
  expect(cropStyle(middle, size)).toStrictEqual({
    height: '100%',
    left: '-50%',
    top: '0%',
    width: '200%',
  });
});

test.each([
  { area: '250 0 1000', move: placeAt(QUARTER, 0) },
  { area: '0 0 1000', move: placeAt(FAR, FAR) },
  { area: '1000 0 1000', move: placeAt(-FAR, 0) },
])('moves the picture to $area and never shows outside of it', ({ area, move }) => {
  expect(areaText(movedCrop(middle, size, move))).toBe(area);
});

test('comes closer between one time and the limit, and stays inside after going back', () => {
  const close = zoomedCrop(middle, size, CLOSE_ZOOM);
  const corner = movedCrop(close, size, placeAt(FAR, FAR));
  expect(areaText(close)).toBe('750 250 500');
  expect(zoomedCrop(middle, size, LARGEST_ZOOM + 1).zoom).toBe(LARGEST_ZOOM);
  expect(areaText(zoomedCrop(corner, size, 0))).toBe('0 0 1000');
});
