import type { Point } from '#source/client/motion/curves';

const HALF = 0.5;
export const LARGEST_ZOOM = 4;
const PERCENT = 100;

export function centeredCrop(size: PhotoSize): PhotoCrop {
  return { x: size.width * HALF, y: size.height * HALF, zoom: 1 };
}

export function cropArea(crop: PhotoCrop, size: PhotoSize): CropArea {
  const side = Math.min(size.height, size.width) / crop.zoom;
  return { side, x: crop.x - side * HALF, y: crop.y - side * HALF };
}

export function cropStyle(crop: PhotoCrop, size: PhotoSize): CropStyle {
  const { side, x, y } = cropArea(crop, size);
  return {
    height: percentOf(size.height, side),
    left: percentOf(-x, side),
    top: percentOf(-y, side),
    width: percentOf(size.width, side),
  };
}

export function movedCrop(crop: PhotoCrop, size: PhotoSize, move: Point): PhotoCrop {
  const { side } = cropArea(crop, size);
  return heldCrop({ ...crop, x: crop.x - move.x * side, y: crop.y - move.y * side }, size);
}

export function zoomedCrop(crop: PhotoCrop, size: PhotoSize, zoom: number): PhotoCrop {
  return heldCrop({ ...crop, zoom: Math.min(LARGEST_ZOOM, Math.max(1, zoom)) }, size);
}

function heldBetween(value: number, side: number, length: number): number {
  return Math.min(length - side * HALF, Math.max(side * HALF, value));
}

function heldCrop(crop: PhotoCrop, size: PhotoSize): PhotoCrop {
  const { side } = cropArea(crop, size);
  return {
    ...crop,
    x: heldBetween(crop.x, side, size.width),
    y: heldBetween(crop.y, side, size.height),
  };
}

function percentOf(length: number, side: number): string {
  return `${String((length / side) * PERCENT)}%`;
}

type CropArea = Point & Readonly<Record<'side', number>>;

type CropStyle = { height: string; left: string; top: string; width: string };

export type PhotoCrop = Point & Readonly<Record<'zoom', number>>;

export type PhotoSize = { height: number; width: number };
