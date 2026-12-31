import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PictureRequest } from '#source/client/scenes/documents/sheet-pictures';
import {
  loadedPicture,
  pictureFor,
  pictureWidth,
  releasePicture,
  startPictureDecoder,
} from '#source/client/scenes/documents/sheet-pictures';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';

const FILE = '/documents/book.webp';
const LARGE_IN_PIXELS = 2000;
const SMALL_IN_PIXELS = 500;
const widths = [LARGE_IN_PIXELS, 1000, SMALL_IN_PIXELS];

class FakeWorker extends EventTarget {
  static created: FakeWorker[] = [];
  readonly postMessage = vi.fn<(request: PictureRequest) => void>();

  constructor() {
    super();
    FakeWorker.created.push(this);
  }
}

function bitmaps(close = vi.fn<() => void>()): ReadonlyArray<ImageBitmap> {
  return widths.map((width) => ({ close, height: 1, width }));
}

function lastWorker(): FakeWorker {
  const worker = FakeWorker.created.at(-1);
  expect.assert(worker != null);
  return worker;
}

function answer(sizes: ReadonlyArray<ImageBitmap>): void {
  const worker = lastWorker();
  const [request] = worker.postMessage.mock.lastCall ?? [];
  worker.dispatchEvent(new MessageEvent('message', { data: { bitmaps: sizes, id: request?.id } }));
}

beforeEach(() => {
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('location', { href: 'https://tree.example.test/' });
  startPictureDecoder();
});

afterEach(() => {
  lastWorker().dispatchEvent(new Event('error'));
  vi.unstubAllGlobals();
});

test('decodes a picture away from the page', async () => {
  const sizes = bitmaps();
  const loading = loadedPicture(FILE);
  expect(lastWorker().postMessage.mock.lastCall?.at(0)).toHaveProperty(
    'address',
    `https://tree.example.test${FILE}`,
  );
  answer(sizes);
  await expect(loading).resolves.toBe(sizes);
});

test('starts one decoder', () => {
  const { length } = FakeWorker.created;
  startPictureDecoder();
  expect(FakeWorker.created).toHaveLength(length);
});

test('decodes in the page when the decoder cannot', async () => {
  const loading = loadedPicture(FILE);
  answer([]);
  await expect(loading).resolves.toStrictEqual([expect.any(FakeImage)]);
});

test('decodes in the page when the decoder breaks', async () => {
  const loading = loadedPicture(FILE);
  lastWorker().dispatchEvent(new Event('error'));
  await expect(loading).resolves.toStrictEqual([expect.any(FakeImage)]);
  await expect(loadedPicture(FILE)).resolves.toStrictEqual([expect.any(FakeImage)]);
});

test.each([
  { chosen: LARGE_IN_PIXELS, wanted: 1500 },
  { chosen: LARGE_IN_PIXELS, wanted: 9000 },
  { chosen: SMALL_IN_PIXELS, wanted: SMALL_IN_PIXELS },
  { chosen: SMALL_IN_PIXELS, wanted: 10 },
])('draws $wanted pixels from the picture of $chosen', ({ chosen, wanted }) => {
  const picture = pictureFor(bitmaps(), wanted);
  expect.assert(picture != null);
  expect(pictureWidth(picture)).toBe(chosen);
});

test('frees every size of a picture', async () => {
  const close = vi.fn<() => void>();
  releasePicture(bitmaps(close));
  expect(close).toHaveBeenCalledTimes(widths.length);
  expect(pictureFor([], SMALL_IN_PIXELS)).toBeNull();
  const loading = loadedPicture(FILE);
  answer([]);
  const picture = await loading;
  expect(() => {
    releasePicture(picture);
  }).not.toThrow();
});
