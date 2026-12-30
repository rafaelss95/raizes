import { MissingCanvasError } from '#source/errors/missing-canvas-error';

const ATTEMPT_COUNT = 2;
const JPEG_QUALITY = 0.82;
const JPEG_TYPE = 'image/jpeg';
const LONGEST_PHOTO_SIDE_IN_PIXELS = 1500;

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

export async function loadedSource(
  source: string,
  attemptCount = ATTEMPT_COUNT,
): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
    return image;
  } catch {
    return attemptCount > 1 ? loadedSource(source, attemptCount - 1) : null;
  }
}

export async function photoJpeg(source: HTMLImageElement): Promise<ArrayBuffer | null> {
  const { naturalHeight, naturalWidth } = source;
  const longest = Math.max(naturalHeight, naturalWidth);
  const scale = Math.min(1, LONGEST_PHOTO_SIDE_IN_PIXELS / longest);
  const size = { height: naturalHeight * scale, width: naturalWidth * scale };
  try {
    return await jpegOf(size, (context, canvas) => {
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
    });
  } catch {
    return null;
  }
}

type DrawPicture = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void;

type PictureSize = { height: number; width: number };
