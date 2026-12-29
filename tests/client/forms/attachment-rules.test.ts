import { expect, test } from 'vitest';
import { fileRefusal, fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { photoScale } from '#source/client/forms/photo';
import {
  attachedFilesText,
  tooLargeFileText,
  tooManyFilesText,
  wrongFileKindText,
} from '#source/client/texts/forms-texts';

const MAXIMUM_BYTE_COUNT = 10_485_760;
const MAXIMUM_FILE_COUNT = 5;
const MAXIMUM_MEGABYTE_COUNT = 10;
const photo = { name: 'photo.jpg', size: 2000, type: 'image/jpeg' };

test('accepts photos and documents up to the limits', () => {
  expect(fileRefusal(photo, 0)).toBeNull();
  expect(fileRefusal({ ...photo, type: 'application/pdf' }, MAXIMUM_FILE_COUNT - 1)).toBeNull();
  expect(fileRefusal({ ...photo, size: MAXIMUM_BYTE_COUNT }, 0)).toBeNull();
});

test('says why a file is left out', () => {
  expect(fileRefusal({ ...photo, type: 'text/plain' }, 0)).toBe(wrongFileKindText(photo.name));
  expect(fileRefusal({ ...photo, type: 'image/svg+xml' }, 0)).toBe(wrongFileKindText(photo.name));
  expect(fileRefusal({ ...photo, size: MAXIMUM_BYTE_COUNT + 1 }, 0)).toBe(
    tooLargeFileText(photo.name, MAXIMUM_MEGABYTE_COUNT),
  );
  expect(fileRefusal(photo, MAXIMUM_FILE_COUNT)).toBe(
    tooManyFilesText(photo.name, MAXIMUM_FILE_COUNT),
  );
});

test.each([
  { byteCount: 10, text: '1 KB' },
  { byteCount: 2048, text: '2 KB' },
  { byteCount: 1_572_864, text: '1,5 MB' },
])('writes $byteCount bytes as $text', ({ byteCount, text }) => {
  expect(fileSizeText(byteCount)).toBe(text);
});

test('tells a photo from a document', () => {
  expect(isImageKind('image/webp')).toBe(true);
  expect(isImageKind('application/pdf')).toBe(false);
});

test.each([
  { height: 1000, scale: 0.5, width: 4000 },
  { height: 600, scale: 1, width: 800 },
])('scales a photo of $width pixels by $scale', ({ height, scale, width }) => {
  expect(photoScale(width, height)).toBe(scale);
});

test('names the sent files in the singular and in the plural', () => {
  expect(attachedFilesText(1)).not.toBe(attachedFilesText(MAXIMUM_FILE_COUNT));
});
