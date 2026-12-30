import { PHOTO_SIDE_IN_PIXELS } from '#source/infrastructure/wire-format';

const BYTE_BASE_NUMBER = 256;
const LENGTH_BYTE_COUNT = 2;
const FRAME_SIDES_START = 5;
const MARKER_BYTE_COUNT = 2;
const markers = {
  baselineFrame: 192,
  comment: 254,
  end: 217,
  extendedFrame: 193,
  firstApplication: 224,
  lastApplication: 239,
  prefix: 255,
  progressiveFrame: 194,
  scan: 218,
  start: 216,
};
const COLOR_PROFILE_NUMBER = 2;
const COLOR_TRANSFORM_NUMBER = 14;
const frameKinds = new Set([
  markers.baselineFrame,
  markers.extendedFrame,
  markers.progressiveFrame,
]);
const keptApplications = new Set([
  markers.firstApplication,
  markers.firstApplication + COLOR_PROFILE_NUMBER,
  markers.firstApplication + COLOR_TRANSFORM_NUMBER,
]);

export function cleanJpeg(bytes: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (!hasMarker(bytes, 0, markers.start) || !hasEnd(bytes)) {
    return null;
  }
  const kept = [bytes.subarray(0, MARKER_BYTE_COUNT)];
  let hasPhotoSides = false;
  let start = MARKER_BYTE_COUNT;
  while (!hasMarker(bytes, start, markers.scan)) {
    const segment = segmentAt(bytes, start);
    if (segment == null) {
      return null;
    }
    if (frameKinds.has(segment.kind)) {
      hasPhotoSides = isPhotoSized(bytes, start);
    }
    if (!isPrivate(segment.kind)) {
      kept.push(bytes.subarray(start, segment.end));
    }
    start = segment.end;
  }
  kept.push(bytes.subarray(start));
  return hasPhotoSides ? joined(kept) : null;
}

function hasEnd(bytes: Uint8Array): boolean {
  return hasMarker(bytes, bytes.length - MARKER_BYTE_COUNT, markers.end);
}

function hasMarker(bytes: Uint8Array, start: number, kind: number): boolean {
  return bytes[start] === markers.prefix && bytes[start + 1] === kind;
}

function isPhotoSized(bytes: Uint8Array, start: number): boolean {
  const sidesStart = start + FRAME_SIDES_START;
  const [highHeight = 0, lowHeight = 0, highWidth = 0, lowWidth = 0] = bytes.subarray(sidesStart);
  const height = highHeight * BYTE_BASE_NUMBER + lowHeight;
  const width = highWidth * BYTE_BASE_NUMBER + lowWidth;
  return height === PHOTO_SIDE_IN_PIXELS && width === PHOTO_SIDE_IN_PIXELS;
}

function isPrivate(kind: number): boolean {
  const isApplication = kind >= markers.firstApplication && kind <= markers.lastApplication;
  return kind === markers.comment || (isApplication && !keptApplications.has(kind));
}

function joined(parts: ReadonlyArray<Uint8Array>): Uint8Array<ArrayBuffer> {
  let length = 0;
  for (const part of parts) {
    length += part.length;
  }
  const result = new Uint8Array(length);
  let start = 0;
  for (const part of parts) {
    result.set(part, start);
    start += part.length;
  }
  return result;
}

function segmentAt(bytes: Uint8Array, start: number): Segment | null {
  const lengthStart = start + MARKER_BYTE_COUNT;
  const [marker, kind, high, low] = bytes.subarray(start, lengthStart + LENGTH_BYTE_COUNT);
  if (marker !== markers.prefix || kind == null || high == null || low == null) {
    return null;
  }
  const length = high * BYTE_BASE_NUMBER + low;
  const end = lengthStart + length;
  return length < LENGTH_BYTE_COUNT || end >= bytes.length ? null : { end, kind };
}

type Segment = { end: number; kind: number };
