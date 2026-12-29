import { MissingCanvasError } from '#source/errors/missing-canvas-error';

const JPEG_QUALITY = 0.82;
const JPEG_TYPE = 'image/jpeg';

export async function jpegOf(size: PictureSize, draw: DrawPicture): Promise<ArrayBuffer> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(size.width);
  canvas.height = Math.round(size.height);
  const context = canvas.getContext('2d');
  if (context == null) {
    throw new MissingCanvasError();
  }
  draw(context, canvas);
  const picture = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, JPEG_TYPE, JPEG_QUALITY);
  });
  if (picture == null) {
    throw new MissingCanvasError();
  }
  Object.assign(canvas, { height: 0, width: 0 });
  return picture.arrayBuffer();
}

export async function loadedSource(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

type DrawPicture = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void;

type PictureSize = { height: number; width: number };
