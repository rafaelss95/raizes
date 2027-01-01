import type { Point } from '#source/client/motion/curves';
import type { PlacedPerson } from '#source/client/tree/canopy-types';
import type { RowItems } from '#source/client/tree/couples';
import { twinIds } from '#source/client/family/twins';
import { isAnyoneBetween } from '#source/client/tree/couples';

const TRUNK_FORK_HEIGHT_IN_PIXELS = 44;

export function twinPoints(
  start: Point,
  { id, x, y }: PlacedPerson,
  { boxes, placedPeople }: RowItems,
): ReadonlyArray<Point> | null {
  const otherTwins = twinIds(id);
  if (otherTwins.length === 0) {
    return null;
  }
  const ids = new Set([id, ...otherTwins]);
  const twins = placedPeople
    .filter((placed) => placed.y === y && ids.has(placed.id))
    .toSorted((one, other) => one.x - other.x);
  const first = twins.at(0);
  const last = twins.at(-1);
  const others = placedPeople.filter((placed) => !twins.includes(placed));
  if (
    first == null ||
    last == null ||
    first === last ||
    isAnyoneBetween({ boxes, placedPeople: others }, [first, last])
  ) {
    return null;
  }
  const end = { x, y: y + 6 };
  return twins.some((twin) => twin.x === start.x)
    ? [{ x: start.x, y: y - TRUNK_FORK_HEIGHT_IN_PIXELS }, end]
    : [start, { x: (first.x + last.x) / 2, y: start.y }, end];
}
