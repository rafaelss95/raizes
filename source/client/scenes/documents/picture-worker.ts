import type { PictureAnswer, PictureRequest } from '#source/client/scenes/documents/sheet-pictures';

const SMALLEST_WIDTH_IN_PIXELS = 400;

addEventListener('message', ({ data }: MessageEvent<PictureRequest>) => {
  answer(data).catch(() => {
    send({ bitmaps: [], id: data.id });
  });
});

async function answer({ address, id }: PictureRequest): Promise<void> {
  const response = await fetch(address);
  const bitmap = await createImageBitmap(await response.blob());
  const bitmaps = [bitmap];
  let width = Math.round(bitmap.width / 2);
  while (width >= SMALLEST_WIDTH_IN_PIXELS) {
    bitmaps.push(await createImageBitmap(bitmap, { resizeQuality: 'high', resizeWidth: width }));
    width = Math.round(width / 2);
  }
  send({ bitmaps, id });
}

function send(message: PictureAnswer): void {
  postMessage(message, { transfer: [...message.bitmaps] });
}
