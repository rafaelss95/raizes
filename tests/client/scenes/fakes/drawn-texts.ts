import type { Point } from '#source/client/motion/curves';
import type { PrintShape } from '#source/client/scenes/print-tree/print-types';
import { pointsOf } from '#tests/client/scenes/fakes/drawn-boxes';

export function textsOutside(
  texts: ReadonlyArray<PrintShape>,
  plates: ReadonlyArray<PrintShape>,
): ReadonlyArray<PrintShape> {
  const cornerLists = plates.map((plate) => pointsOf(plate));
  return texts.filter((text) => {
    const points = pointsOf(text);
    return (
      points.length > 0 &&
      !cornerLists.some((corners) => points.every((point) => isInside(point, corners)))
    );
  });
}

function isInside({ x, y }: Point, corners: ReadonlyArray<Point>): boolean {
  let isIn = false;
  let before = corners.at(-1) ?? { x, y };
  for (const corner of corners) {
    const isCrossing =
      corner.y > y !== before.y > y &&
      x < ((before.x - corner.x) * (y - corner.y)) / (before.y - corner.y) + corner.x;
    isIn = isIn !== isCrossing;
    before = corner;
  }
  return isIn;
}
