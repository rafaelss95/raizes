import type { Point } from '#source/client/motion/curves';

export const HALF = 0.5;

export function centerOf({ height, left, top, width }: DOMRect): Point {
  return { x: left + width * HALF, y: top + height * HALF };
}
