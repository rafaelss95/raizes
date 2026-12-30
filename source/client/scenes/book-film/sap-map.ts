import { blankSheet } from '#source/client/scenes/book-film/sheets';

const DIAGONAL = 1.41;
const foot = { x: 203, y: 362 };
const HEART_DEPTH = 11;
const INK_ALPHA = 90;
export const MAP_SIDE = 400;
const PIXEL_COUNT = MAP_SIDE * MAP_SIDE;
const THICKENING = 4.2;
export const TREE_SIDE = 800;
const steps = [
  { length: 1, move: 1 },
  { length: 1, move: -1 },
  { length: 1, move: MAP_SIDE },
  { length: 1, move: -MAP_SIDE },
  { length: DIAGONAL, move: MAP_SIDE + 1 },
  { length: DIAGONAL, move: MAP_SIDE - 1 },
  { length: DIAGONAL, move: 1 - MAP_SIDE },
  { length: DIAGONAL, move: -MAP_SIDE - 1 },
];

export function createdSapMap(limbs: Path2D): SapMap {
  const isWood = woodOf(limbs);
  const distances = distancesFromFoot(isWood);
  const depths = woodDepths(isWood);
  const longest = longestDistance(isWood, distances);
  const moments = distances.map(
    (distance, index) =>
      distance + THICKENING * (HEART_DEPTH - Math.min(HEART_DEPTH, depths[index] ?? 0)),
  );
  return { distances, last: longest + THICKENING * HEART_DEPTH, longest, moments };
}

function distancesFromFoot(isWood: Float32Array): Float32Array {
  const distances = new Float32Array(PIXEL_COUNT).fill(Infinity);
  const waiting: number[][] = [];
  const reach = (index: number, distance: number): void => {
    if (distance < (distances[index] ?? 0)) {
      distances[index] = distance;
      (waiting[Math.floor(distance)] ??= []).push(index);
    }
  };
  const spread = (index: number, distance: number): void => {
    for (const { length, move } of steps) {
      reach(index + move, distance + length * (isWood[index + move] === 1 ? 1 : 6));
    }
  };
  reach(foot.y * MAP_SIDE + foot.x, 0);
  for (let level = 0; level < waiting.length; level += 1) {
    for (const index of waiting[level] ?? []) {
      const distance = distances[index] ?? 0;
      if (Math.floor(distance) === level) {
        spread(index, distance);
      }
    }
    waiting[level] = [];
  }
  return distances;
}

function longestDistance(isWood: Float32Array, distances: Float32Array): number {
  let longest = 1;
  for (const [index, distance] of distances.entries()) {
    longest = isWood[index] === 1 ? Math.max(longest, distance) : longest;
  }
  return longest;
}

function neighborDepth(depths: Float32Array, index: number, direction: number): number {
  return Math.min(
    depths[index + direction] ?? 0,
    depths[index + direction * MAP_SIDE] ?? 0,
    depths[index + direction * (MAP_SIDE + 1)] ?? 0,
    depths[index + direction * (MAP_SIDE - 1)] ?? 0,
  );
}

function woodDepths(isWood: Float32Array): Float32Array {
  const depths = new Float32Array(PIXEL_COUNT);
  for (let index = 0; index < PIXEL_COUNT; index += 1) {
    depths[index] = (isWood[index] ?? 0) * (1 + neighborDepth(depths, index, -1));
  }
  for (let index = PIXEL_COUNT - 1; index >= 0; index -= 1) {
    depths[index] = Math.min(depths[index] ?? 0, 1 + neighborDepth(depths, index, 1));
  }
  return depths;
}

function woodOf(limbs: Path2D): Float32Array {
  const { context } = blankSheet({ height: TREE_SIDE, width: TREE_SIDE }, MAP_SIDE / TREE_SIDE);
  context.fill(limbs);
  const { data } = context.getImageData(0, 0, MAP_SIDE, MAP_SIDE);
  return Float32Array.from({ length: PIXEL_COUNT }, (_item, index) =>
    (data[index * 4 + 3] ?? 0) > INK_ALPHA ? 1 : 0,
  );
}

export type SapMap = {
  distances: Float32Array;
  last: number;
  longest: number;
  moments: Float32Array;
};
