import { PHOTO_SIDE_IN_PIXELS } from '#source/infrastructure/wire-format';

const APPLICATION_KIND = 224;
const BYTE_BASE = 256;
const COMMENT_KIND = 254;
const END_KIND = 217;
const FRAME_KIND = 192;
const LENGTH_BYTE_COUNT = 2;
const PREFIX = 255;
export const PRIVATE_KIND = 225;
export const PRIVATE_PLACE = 'taken at the north lake';
const SAMPLE_BIT_COUNT = 8;
const SCAN_KIND = 218;
const START_KIND = 216;
const TABLE_KIND = 219;
const encoder = new TextEncoder();
const headerBytes = segment(APPLICATION_KIND, 'JFIF');
export const scan = [PREFIX, SCAN_KIND, 0, LENGTH_BYTE_COUNT, 1, PREFIX, 0];
const frameBytes = frameOf(PHOTO_SIDE_IN_PIXELS);
const tableBytes = segment(TABLE_KIND, 'table');

export function frameOf(side: number): ReadonlyArray<number> {
  const sides = [side, side].flatMap((one) => [Math.floor(one / BYTE_BASE), one % BYTE_BASE]);
  const contentBytes = [SAMPLE_BIT_COUNT, ...sides];
  return [PREFIX, FRAME_KIND, 0, contentBytes.length + LENGTH_BYTE_COUNT, ...contentBytes];
}

export function jpegWith(parts: ReadonlyArray<ReadonlyArray<number>>): Uint8Array<ArrayBuffer> {
  return new Uint8Array([PREFIX, START_KIND, parts.flat(), PREFIX, END_KIND].flat());
}

export function photoJpeg(): Uint8Array<ArrayBuffer> {
  const exifBytes = segment(PRIVATE_KIND, `Exif ${PRIVATE_PLACE}`);
  return jpegWith([
    headerBytes,
    exifBytes,
    segment(COMMENT_KIND, PRIVATE_PLACE),
    tableBytes,
    frameBytes,
    scan,
  ]);
}

export function plainJpeg(): Uint8Array<ArrayBuffer> {
  return jpegWith([headerBytes, tableBytes, frameBytes, scan]);
}

export function segmentOfLength(kind: number, length: number): ReadonlyArray<number> {
  return [PREFIX, kind, length, length];
}

function segment(kind: number, text: string): ReadonlyArray<number> {
  const content = encoder.encode(text);
  return [PREFIX, kind, 0, content.length + LENGTH_BYTE_COUNT, ...content];
}
