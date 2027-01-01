import type { Limb, Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import type { Vector } from '#source/client/scenes/tree-3d/vectors';
import { flexibilityAt, lightAt } from '#source/client/scenes/tree-3d/tree-leaves';
import {
  added,
  crossed,
  curvePoint,
  distanceBetween,
  dotProduct,
  perpendicular,
  scaled,
  unit,
  valuesOf,
} from '#source/client/scenes/tree-3d/vectors';

const SIDE_COUNT = 8;
const FULL_TURN = 6.28318;

export function limbMesh({ limbs, people }: Tree3D): Float32Array<ArrayBuffer> {
  const values: number[] = [];
  for (const [index, limb] of limbs.entries()) {
    const rings = limbRings(limb, index, (point) => lightAt(point, people));
    for (const [step, ringCorners] of rings.slice(0, -1).entries()) {
      pushBand(values, ringCorners, rings[step + 1] ?? ringCorners);
    }
  }
  return new Float32Array(values);
}

function limbRings(
  limb: Limb,
  index: number,
  light: (point: Vector) => number,
): ReadonlyArray<Ring> {
  const stepCount = stepCountOf(limb);
  const length = distanceBetween(limb.curve.end, limb.curve.start);
  const rings: Ring[] = [];
  let lateral: Vector | null = null;
  for (let step = 0; step <= stepCount; step += 1) {
    const progress = step / stepCount;
    const direction = directionAt(limb, progress);
    lateral = unit(
      lateral == null
        ? perpendicular(direction, 0)
        : added(lateral, direction, -dotProduct(lateral, direction)),
    );
    const point = curvePoint(limb.curve, progress);
    rings.push(
      ringAt(limb, {
        direction,
        index,
        lateral,
        light: light(point),
        point,
        progress,
        skin: progress * length * 3 + index,
      }),
    );
  }
  return rings;
}

function directionAt({ curve }: Limb, progress: number): Vector {
  const next = curvePoint(curve, Math.min(1, progress + 0.01));
  const before = curvePoint(curve, Math.max(0, progress - 0.01));
  return unit(added(next, before, -1));
}

function pushBand(values: number[], ringCorners: Ring, next: Ring): void {
  for (let side = 0; side < SIDE_COUNT; side += 1) {
    const first = ringCorners[side] ?? [];
    const second = next[side] ?? [];
    const third = next[side + 1] ?? [];
    const fourth = ringCorners[side + 1] ?? [];
    values.push(...[first, second, third, first, third, fourth].flat());
  }
}

function ringAt(limb: Limb, section: Section): Ring {
  const { direction, index, lateral, light, point, progress, skin } = section;
  const across = crossed(direction, lateral);
  const base = limb.curve.start.y < 0 ? 1 + 0.9 * Math.exp(-progress * 9) : 1;
  const radius = (limb.startRadius + (limb.endRadius - limb.startRadius) * progress) * base;
  const time = limb.startTime + (limb.endTime - limb.startTime) * progress;
  const skinWidth = Math.max(0.5, limb.startRadius * (limb.isTrunk ? 11 : 7));
  return Array.from({ length: SIDE_COUNT + 1 }, (_empty, side) => {
    const angle = (side / SIDE_COUNT) * FULL_TURN;
    const normal = added(scaled(lateral, Math.cos(angle)), across, Math.sin(angle));
    return [
      valuesOf(point),
      valuesOf(normal),
      [
        radius * (1 + 0.1 * Math.sin(angle * 3 + index + progress * 5)),
        time,
        flexibilityAt(point),
        light,
        Math.abs((side / SIDE_COUNT) * 2 - 1) * skinWidth,
        skin,
      ],
    ].flat();
  });
}

function stepCountOf({ isTrunk, startRadius }: Limb): number {
  if (isTrunk) {
    return 14;
  }
  return startRadius > 0.06 ? 10 : 6;
}

type Ring = ReadonlyArray<ReadonlyArray<number>>;

type Section = {
  direction: Vector;
  index: number;
  lateral: Vector;
  light: number;
  point: Vector;
  progress: number;
  skin: number;
};
