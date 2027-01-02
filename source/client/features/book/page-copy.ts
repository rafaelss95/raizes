import type { Draw } from '#source/client/design-system/drawing';
import { canvasContext } from '#source/client/scenes/camera/canvas-frame';

const copies = new WeakMap<HTMLCanvasElement, Draw>();

export function copyOf(art: HTMLCanvasElement | null): Draw | null {
  if (art == null) {
    return null;
  }
  const known = copies.get(art);
  const draw = known ?? ((canvas): void => copyPage(art, canvas));
  copies.set(art, draw);
  return draw;
}

function copyPage(art: HTMLCanvasElement, canvas: HTMLCanvasElement): void {
  const { height, width } = art;
  Object.assign(canvas, { height, width });
  canvasContext(canvas).drawImage(art, 0, 0);
}
