import type { Point } from '#source/client/motion/curves';
import type { PhotoCrop, PhotoSize } from '#source/client/photos/photo-crop';
import { elementOf } from '#source/client/page/dom';
import {
  centeredCrop,
  cropArea,
  cropStyle,
  movedCrop,
  zoomedCrop,
} from '#source/client/photos/photo-crop';
import { PHOTO_SIDE_IN_PIXELS } from '#source/infrastructure/wire-format';

const JPEG_QUALITY = 0.86;
const KEY_STEP = 0.04;
const WHEEL_RATE = 0.002;
const keyMoves = new Map<string, Point>([
  ['ArrowDown', { x: 0, y: -KEY_STEP }],
  ['ArrowLeft', { x: KEY_STEP, y: 0 }],
  ['ArrowRight', { x: -KEY_STEP, y: 0 }],
  ['ArrowUp', { x: 0, y: KEY_STEP }],
]);

export class PhotoStage {
  readonly #fingers = new Map<number, Point>();
  readonly #picture: HTMLImageElement;
  readonly #size: PhotoSize;
  #crop: PhotoCrop;

  constructor(picture: HTMLImageElement) {
    this.#picture = picture;
    this.#size = { height: picture.naturalHeight, width: picture.naturalWidth };
    this.#crop = centeredCrop(this.#size);
    this.#listen();
    this.#draw();
  }

  jpeg(): Promise<Blob | null> {
    const canvas = document.createElement('canvas');
    canvas.height = PHOTO_SIDE_IN_PIXELS;
    canvas.width = PHOTO_SIDE_IN_PIXELS;
    const context = canvas.getContext('2d');
    if (context == null) {
      return Promise.resolve(null);
    }
    const { side, x, y } = cropArea(this.#crop, this.#size);
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      this.#picture,
      x,
      y,
      side,
      side,
      0,
      0,
      PHOTO_SIDE_IN_PIXELS,
      PHOTO_SIDE_IN_PIXELS,
    );
    return new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
    });
  }

  zoomTo(zoom: number): void {
    this.#show(zoomedCrop(this.#crop, this.#size, zoom));
  }

  #draw(): void {
    Object.assign(this.#picture.style, cropStyle(this.#crop, this.#size));
    elementOf('photo-zoom', HTMLInputElement).value = String(this.#crop.zoom);
  }

  #listen(): void {
    const stage = elementOf('photo-stage', HTMLElement);
    stage.prepend(this.#picture);
    stage.addEventListener('pointerdown', (event) => {
      stage.setPointerCapture(event.pointerId);
      this.#fingers.set(event.pointerId, pointOf(event));
    });
    stage.addEventListener('pointermove', (event) => {
      this.#move(event, stage.clientWidth);
    });
    for (const type of ['pointercancel', 'pointerup'] as const) {
      stage.addEventListener(type, ({ pointerId }) => {
        this.#fingers.delete(pointerId);
      });
    }
    stage.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.zoomTo(this.#crop.zoom * Math.exp(-event.deltaY * WHEEL_RATE));
    });
    stage.addEventListener('keydown', (event) => {
      const move = keyMoves.get(event.key);
      if (move != null) {
        event.preventDefault();
        this.#show(movedCrop(this.#crop, this.#size, move));
      }
    });
  }

  #move(event: PointerEvent, stageWidth: number): void {
    const before = this.#fingers.get(event.pointerId);
    if (before == null) {
      return;
    }
    const spread = this.#spread();
    const after = pointOf(event);
    this.#fingers.set(event.pointerId, after);
    const share = 1 / (stageWidth * this.#fingers.size);
    const move = { x: (after.x - before.x) * share, y: (after.y - before.y) * share };
    const crop = movedCrop(this.#crop, this.#size, move);
    const zoom = spread === 0 ? crop.zoom : (crop.zoom * this.#spread()) / spread;
    this.#show(zoomedCrop(crop, this.#size, zoom));
  }

  #show(crop: PhotoCrop): void {
    this.#crop = crop;
    this.#draw();
  }

  #spread(): number {
    const [one, other] = this.#fingers.values();
    return one == null || other == null ? 0 : Math.hypot(one.x - other.x, one.y - other.y);
  }
}

function pointOf({ clientX, clientY }: PointerEvent): Point {
  return { x: clientX, y: clientY };
}
