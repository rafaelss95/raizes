import type { Point } from '#source/client/motion/curves';

export function originOf({ x, y }: Point): string {
  return `${x.toFixed(1)}px ${y.toFixed(1)}px`;
}
