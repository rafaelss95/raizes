const requests = new Map<number, (bitmaps: ReadonlyArray<ImageBitmap>) => void>();
const decoder: PictureDecoder = { requestCount: 0, worker: null };

export async function loadedPicture(file: string): Promise<SheetImage> {
  const bitmaps = await bitmapsOf(file);
  if (bitmaps.length > 0) {
    return bitmaps;
  }
  const picture = new Image();
  picture.src = file;
  await picture.decode();
  return [picture];
}

export function pictureFor(sizes: SheetImage, width: number): SheetSource | null {
  const [largest = null] = sizes;
  return sizes.findLast((size) => pictureWidth(size) >= width) ?? largest;
}

export function releasePicture(sizes: SheetImage): void {
  for (const size of sizes) {
    if (!('close' in size)) {
      continue;
    }
    size.close();
  }
}

export function startPictureDecoder(): void {
  if (!('Worker' in globalThis) || decoder.worker != null) {
    return;
  }
  const worker = new Worker(new URL('picture-worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }: MessageEvent<PictureAnswer>) => {
    requests.get(data.id)?.(data.bitmaps);
    requests.delete(data.id);
  });
  worker.addEventListener('error', () => {
    decoder.worker = null;
    for (const answer of requests.values()) {
      answer([]);
    }
    requests.clear();
  });
  decoder.worker = worker;
}

function bitmapsOf(file: string): Promise<ReadonlyArray<ImageBitmap>> {
  const { worker } = decoder;
  if (worker == null) {
    return Promise.resolve([]);
  }
  decoder.requestCount += 1;
  const id = decoder.requestCount;
  const request: PictureRequest = { address: new URL(file, location.href).href, id };
  return new Promise((resolve) => {
    requests.set(id, resolve);
    worker.postMessage(request, { transfer: [] });
  });
}

export function pictureWidth(image: SheetSource): number {
  return 'naturalWidth' in image ? image.naturalWidth : image.width;
}

export type PictureAnswer = { bitmaps: ReadonlyArray<ImageBitmap>; id: number };

type PictureDecoder = { requestCount: number; worker: Worker | null };

export type PictureRequest = { address: string; id: number };

export type SheetImage = ReadonlyArray<SheetSource>;

export type SheetSource = HTMLImageElement | ImageBitmap;
