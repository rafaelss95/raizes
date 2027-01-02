const JPEG_QUALITY = 0.86;
const LARGEST_SIDE_IN_PIXELS = 2000;

export function photoScale(width: number, height: number): number {
  return Math.min(1, LARGEST_SIDE_IN_PIXELS / Math.max(width, height));
}

export async function smallerPhoto(file: File): Promise<Blob> {
  try {
    const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = photoScale(photo.width, photo.height);
    return scale === 1 ? file : ((await jpegOf(photo, scale)) ?? file);
  } catch {
    return file;
  }
}

function jpegOf(photo: ImageBitmap, scale: number): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.height = Math.round(photo.height * scale);
  canvas.width = Math.round(photo.width * scale);
  const context = canvas.getContext('2d');
  if (context == null) {
    return Promise.resolve(null);
  }
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
}
