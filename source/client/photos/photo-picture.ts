import type { PhotoCrop, PhotoSize } from '#source/client/photos/photo-crop';
import { cropArea } from '#source/client/photos/photo-crop';
import { loadedSource } from '#source/client/scenes/book/book-pictures';
import { newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { PHOTO_SIDE_IN_PIXELS } from '#source/infrastructure/wire-format';

const JPEG_QUALITY = 0.86;

export async function openedPicture(file: File): Promise<PhotoPicture | null> {
  const address = URL.createObjectURL(file);
  const image = await loadedSource(address);
  if (image == null || image.naturalWidth === 0) {
    URL.revokeObjectURL(address);
    return null;
  }
  return { address, image, size: { height: image.naturalHeight, width: image.naturalWidth } };
}

export function pictureJpeg({ image, size }: PhotoPicture, crop: PhotoCrop): Promise<Blob | null> {
  const canvas = newCanvas({ height: PHOTO_SIDE_IN_PIXELS, width: PHOTO_SIDE_IN_PIXELS });
  const context = canvas.getContext('2d');
  if (context == null) {
    return Promise.resolve(null);
  }
  const { side, x, y } = cropArea(crop, size);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, x, y, side, side, 0, 0, PHOTO_SIDE_IN_PIXELS, PHOTO_SIDE_IN_PIXELS);
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
}

export type PhotoPicture = { address: string; image: HTMLImageElement; size: PhotoSize };
