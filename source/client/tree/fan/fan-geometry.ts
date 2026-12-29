import type { TreeArea } from '#source/client/controls/drawer-space';
import type { Point } from '#source/client/motion/curves';

const core = { minimum: 44, share: 0.13 };
export const LAST_CURVED_RING = 3;
const margins = {
  flatHeight: 84,
  flatWidth: 20,
  side: 12,
  uprightHeight: 20,
  uprightWidth: 16,
  whole: 8,
};
const ringWeights = { curved: 1, straight: 1.45 };

export function fanShape({ height, width }: TreeArea, turnCount: number): FanShape {
  const isUpright = height >= width;
  const maximumRadius = isUpright
    ? Math.min(width - margins.uprightWidth, (height - margins.uprightHeight) / 2)
    : Math.min(height - margins.flatHeight, width / 2 - margins.flatWidth);
  const long = maximumRadius * 2 + margins.whole;
  const short = maximumRadius + margins.side;
  const worldWidth = isUpright ? short : long;
  const worldHeight = isUpright ? long : short;
  const edge = margins.side / 2;
  return {
    center: isUpright
      ? { x: edge, y: worldHeight / 2 }
      : { x: worldWidth / 2, y: worldHeight - edge },
    isUpright,
    radius: ringRadius(maximumRadius, turnCount),
    startAngle: isUpright ? -Math.PI / 2 : -Math.PI,
    worldHeight,
    worldWidth,
  };
}

export function pointAt({ center }: FanShape, distance: number, angle: number): Point {
  return { x: center.x + distance * Math.cos(angle), y: center.y + distance * Math.sin(angle) };
}

export function rowSectors(
  row: FanRow,
  ring: number,
  children: FanRow,
  shape: FanShape,
): ReadonlyArray<FanSector> {
  const count = row.length;
  const distance = ((shape.radius[ring - 1] ?? 0) + (shape.radius[ring] ?? 0)) / 2;
  return row.map((id, index) => {
    const startAngle = shape.startAngle + (Math.PI * index) / count;
    const endAngle = startAngle + Math.PI / count;
    const middleAngle = (startAngle + endAngle) / 2;
    return {
      childId: children[Math.floor(index / 2)] ?? null,
      count,
      endAngle,
      id,
      index,
      middleAngle,
      ring,
      startAngle,
      ...pointAt(shape, distance, middleAngle),
    };
  });
}

export function rootPosition({ center: { x, y }, isUpright, radius }: FanShape): Point {
  const [coreRadius = 0] = radius;
  const half = coreRadius / 2;
  return isUpright ? { x: x + half, y } : { x, y: y - half };
}

function ringRadius(maximumRadius: number, turnCount: number): ReadonlyArray<number> {
  const coreRadius = Math.max(core.minimum, maximumRadius * core.share);
  const weights = [...Array.from({ length: turnCount }).keys()].map((index) =>
    index < LAST_CURVED_RING ? ringWeights.curved : ringWeights.straight,
  );
  let weightSum = 0;
  for (const weight of weights) {
    weightSum += weight;
  }
  const radius = [coreRadius];
  let last = coreRadius;
  for (const weight of weights) {
    last += ((maximumRadius - coreRadius) * weight) / weightSum;
    radius.push(last);
  }
  return radius;
}

export type FanRow = ReadonlyArray<string | null>;

export type FanSector = {
  childId: string | null;
  count: number;
  endAngle: number;
  id: string | null;
  index: number;
  middleAngle: number;
  ring: number;
  startAngle: number;
  x: number;
  y: number;
};

export type FanShape = {
  center: Point;
  isUpright: boolean;
  radius: ReadonlyArray<number>;
  startAngle: number;
  worldHeight: number;
  worldWidth: number;
};
