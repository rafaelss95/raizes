import type { Point } from '#source/client/motion/curves';
import type { WorldArea } from '#source/client/tree/world-area';
import { areaOf } from '#source/client/tree/world-area';

export enum Nearness {
  NEAR = 'near',
  RESTING = 'resting',
  WAITING = 'waiting',
}

export function isAway(nearness: Nearness): boolean {
  return nearness !== Nearness.NEAR;
}

export function isWaiting(nearness: Nearness): boolean {
  return nearness === Nearness.WAITING;
}

export function limbKey({ childId, parentId }: LinkedPair): string {
  return `${parentId}>${childId}`;
}

export function scenePart<T extends object>(
  key: string,
  points: ReadonlyArray<Point>,
  look: T,
): ScenePart<T> {
  return { area: areaOf(points), key, look };
}

export function withUniqueKeys<T extends object>(
  parts: ReadonlyArray<ScenePart<T>>,
): ReadonlyArray<ScenePart<T>> {
  const counts = new Map<string, number>();
  return parts.map((part) => {
    const count = counts.get(part.key) ?? 0;
    counts.set(part.key, count + 1);
    return count === 0 ? part : { ...part, key: `${part.key} ${count}` };
  });
}

type LinkedPair = { childId: string; parentId: string };

export type ScenePart<T extends object> = { area: WorldArea; key: string; look: T };
