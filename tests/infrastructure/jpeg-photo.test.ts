import { expect, test } from 'vitest';
import { cleanJpeg } from '#source/infrastructure/jpeg-photo';
import {
  frameOf,
  jpegWith,
  photoJpeg,
  plainJpeg,
  PRIVATE_KIND,
  PRIVATE_PLACE,
  scan,
  segmentOfLength,
} from '#tests/support/photo-jpeg';

const LARGE_SIDE = 20_000;
const LONG_LENGTH = 100;

test('takes the place and the comments out of a photo and keeps the picture', () => {
  expect(new TextDecoder().decode(photoJpeg())).toContain(PRIVATE_PLACE);
  expect(cleanJpeg(photoJpeg())).toStrictEqual(plainJpeg());
  expect(cleanJpeg(plainJpeg())).toStrictEqual(plainJpeg());
});

test.each([
  ['nothing', new Uint8Array()],
  ['another kind of file', new TextEncoder().encode('<svg onload="alert(1)"></svg>')],
  ['a photo without its end', plainJpeg().slice(0, -1)],
  ['a photo without its start', plainJpeg().slice(1)],
  ['a photo without a picture', jpegWith([])],
  ['a photo of another size', jpegWith([frameOf(LARGE_SIDE), scan])],
  ['a photo without its size', jpegWith([scan])],
  ['a segment without a length', jpegWith([segmentOfLength(PRIVATE_KIND, 0), scan])],
  ['a segment longer than the file', jpegWith([segmentOfLength(PRIVATE_KIND, LONG_LENGTH), scan])],
])('refuses %s', (_name, bytes) => {
  expect(cleanJpeg(bytes)).toBeNull();
});
