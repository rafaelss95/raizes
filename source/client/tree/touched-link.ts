import type { Point } from '#source/client/motion/curves';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { parentIds } from '#source/client/family/relatives';

const REACH_IN_PIXELS = 13.5;
const STEP_IN_PIXELS = 1.5;
const sides = [
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
];

export function touchedLink({ x, y }: Point): string | null {
  for (let distance = 0; distance <= REACH_IN_PIXELS; distance += STEP_IN_PIXELS) {
    for (const side of sides) {
      const element = document.elementFromPoint(x + side.x * distance, y + side.y * distance);
      const link = element == null ? null : linkOf(element);
      if (link != null) {
        return link;
      }
    }
  }
  return null;
}

function linkOf(element: Element): string | null {
  const union = element.closest<HTMLElement | SVGElement>('[data-link]')?.dataset.link;
  const { child, parent } =
    element.closest<HTMLElement | SVGElement>('[data-child]')?.dataset ?? {};
  if (union != null || child == null) {
    return union ?? null;
  }
  const other = child === parent ? parentIds(child).at(0) : parent;
  return other == null ? null : [child, other].join(VALUE_SEPARATOR);
}
