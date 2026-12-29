import { afterEach, expect, test, vi } from 'vitest';
import { photoScale, smallerPhoto } from '#source/client/forms/photo';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';

const LARGE_WIDTH_IN_PIXELS = 4000;
const photo = new File(['photo'], 'photo.png', { type: 'image/png' });
const smaller = new Blob(['small'], { type: 'image/jpeg' });

afterEach(() => {
  vi.unstubAllGlobals();
});

function showPhotoOf(width: number, result: Blob | null): FakeCanvas {
  const canvas = new FakeCanvas('canvas');
  const toBlob = (onReady: (blob: Blob | null) => void): void => {
    onReady(result);
  };
  Object.assign(canvas, { toBlob });
  vi.stubGlobal('document', { createElement: () => canvas });
  vi.stubGlobal('createImageBitmap', async () => {
    await Promise.resolve();
    return { height: 1000, width };
  });
  return canvas;
}

test.each([
  { height: 1000, scale: 1, width: 1500 },
  { height: 1000, scale: 0.5, width: 4000 },
  { height: 8000, scale: 0.25, width: 1000 },
])('shrinks only a photo with a side that is too long', ({ height, scale, width }) => {
  expect(photoScale(width, height)).toBe(scale);
});

test('draws a large photo again in a smaller size', async () => {
  const canvas = showPhotoOf(LARGE_WIDTH_IN_PIXELS, smaller);
  await expect(smallerPhoto(photo)).resolves.toBe(smaller);
  expect(canvas).toMatchObject({ height: 500, width: 2000 });
});

test.each([
  { result: smaller, width: 1500 },
  { result: null, width: 4000 },
])('keeps the photo when it is small or cannot be drawn', async ({ result, width }) => {
  showPhotoOf(width, result);
  await expect(smallerPhoto(photo)).resolves.toBe(photo);
});

test('keeps a photo that the browser cannot read', async () => {
  vi.stubGlobal('createImageBitmap', vi.fn<() => Promise<never>>().mockRejectedValue(photo));
  await expect(smallerPhoto(photo)).resolves.toBe(photo);
});

test('keeps the photo when the browser has no canvas to draw on', async () => {
  const canvas = showPhotoOf(LARGE_WIDTH_IN_PIXELS, smaller);
  Object.assign(canvas, { getContext: () => null });
  await expect(smallerPhoto(photo)).resolves.toBe(photo);
});
