import { beforeEach, expect, test, vi } from 'vitest';
import type { PictureAnswer } from '#source/client/scenes/documents/sheet-pictures';

const request = { address: 'https://tree.example.test/documents/book.webp', id: 7 };
const WIDTH_IN_PIXELS = 2000;
const halves = [WIDTH_IN_PIXELS, 1000, 500];
const page = new EventTarget();
const postMessage = vi.fn<(answer: PictureAnswer, options: StructuredSerializeOptions) => void>();

vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
vi.stubGlobal('postMessage', postMessage);
vi.stubGlobal(
  'createImageBitmap',
  (_source: unknown, { resizeWidth = WIDTH_IN_PIXELS }: ImageBitmapOptions = {}) =>
    Promise.resolve({ width: resizeWidth }),
);
await import('#source/client/scenes/documents/picture-worker');

async function ask(): Promise<SentAnswer> {
  page.dispatchEvent(new MessageEvent('message', { data: request }));
  await vi.waitFor(() => {
    expect(postMessage).toHaveBeenCalledOnce();
  });
  const [answer = null, { transfer = [] } = {}] = postMessage.mock.lastCall ?? [];
  return { answer, transferCount: transfer.length };
}

beforeEach(() => {
  postMessage.mockClear();
});

test('answers with the picture and its smaller sizes', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('picture')));
  const { answer, transferCount } = await ask();
  expect(answer?.id).toBe(request.id);
  expect(answer?.bitmaps.map(({ width }) => width)).toStrictEqual(halves);
  expect(transferCount).toBe(halves.length);
});

test('answers with nothing when the picture does not come', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await expect(ask()).resolves.toStrictEqual({
    answer: { bitmaps: [], id: request.id },
    transferCount: 0,
  });
});

type SentAnswer = { answer: PictureAnswer | null; transferCount: number };
