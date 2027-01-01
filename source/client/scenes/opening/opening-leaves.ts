import type { OpeningLeaf, OpeningNode } from '#source/client/scenes/opening/opening-types';
import { parentIds } from '#source/client/family/relatives';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { leafColors, SceneSide } from '#source/client/scenes/opening/night-colors';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';

const CROWDED_DISTANCE_IN_PIXELS = 20;
const FULL_TURN = 6.28;
const LOWEST_LEAF_INDEX = 4;
const LOWEST_TRUNK_LEAF_INDEX = 14;
const UPWARD_ANGLE = -Math.PI / 2;

export function lonelyLeaves(id: string): ReadonlyArray<OpeningLeaf> {
  return [...Array.from({ length: 64 }).keys()].map((index) => {
    const seed = `${id}s${String(index)}`;
    const angle = UPWARD_ANGLE + (seededNoise(seed, 1) - 0.5) * 4.4;
    const reach = 34 + seededNoise(seed, 2) * 30;
    return newLeaf(seed, SceneSide.ROOT, {
      angle: angle + (seededNoise(seed, 3) - 0.5),
      moment: 1.2 + seededNoise(seed, 4) * 1.4,
      size: 0.6 + seededNoise(seed, 5) * 0.6,
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach,
    });
  });
}

export function nodeLeaves(node: OpeningNode): ReadonlyArray<OpeningLeaf> {
  if (node.child == null) {
    return [];
  }
  const isCrowded = node.neighbors.some(({ distance }) => distance < CROWDED_DISTANCE_IN_PIXELS);
  return isCrowded
    ? crownLeaves(node)
    : [limbLeaves(node, node.child.level), crownLeaves(node)].flat();
}

function crownLeaves(node: OpeningNode): ReadonlyArray<OpeningLeaf> {
  const crown =
    parentIds(node.id).length === 0
      ? { count: 30, reach: 27, spread: 4.6 }
      : { count: 11, reach: 16, spread: 5.6 };
  return [...Array.from({ length: crown.count }).keys()].map((index) => {
    const seed = `${node.id}c${String(index)}`;
    const angle = UPWARD_ANGLE + (seededNoise(seed, 1) - 0.5) * crown.spread;
    const reach = 15 + Math.sqrt(seededNoise(seed, 2)) * crown.reach;
    return newLeaf(seed, node.side, {
      angle: angle + (seededNoise(seed, 3) - 0.5) * 0.9,
      moment: node.birthTime + openingDurations.generation * 0.8 + seededNoise(seed, 4) * 0.8,
      size: 0.7 + seededNoise(seed, 5) * 0.55,
      x: node.x + Math.cos(angle) * reach,
      y: node.y + Math.sin(angle) * reach * 0.92,
    });
  });
}

function limbLeaves(node: OpeningNode, childLevel: number): ReadonlyArray<OpeningLeaf> {
  const lowest = childLevel === 0 ? LOWEST_TRUNK_LEAF_INDEX : LOWEST_LEAF_INDEX;
  return node.limbPoints.flatMap((point, index) => {
    const nextPoint = node.limbPoints[index + 1];
    if (index < lowest || index >= node.limbPoints.length - 2 || nextPoint == null) {
      return [];
    }
    const seed = `${node.id}${String(index)}`;
    const turn = 0.6 + seededNoise(seed, 1) * 0.9;
    const direction = Math.atan2(nextPoint.y - point.y, nextPoint.x - point.x);
    const angle = direction + (seededNoise(seed, 9) > 0.5 ? 1 : -1) * turn;
    const reach = 2 + seededNoise(seed, 4) * 13;
    const growth = openingDurations.generation * (index / 30);
    return newLeaf(seed, node.side, {
      angle,
      moment: node.birthTime + growth + 0.15 + seededNoise(seed, 5) * 0.5,
      size: 0.62 + seededNoise(seed, 6) * 0.5,
      x: point.x + Math.cos(angle) * reach,
      y: point.y + Math.sin(angle) * reach,
    });
  });
}

function newLeaf(seed: string, side: SceneSide, place: LeafPlace): OpeningLeaf {
  const colors = leafColors[side];
  const [firstColor] = colors;
  return {
    ...place,
    color: colors[Math.floor(seededNoise(seed, 2) * 2.99)] ?? firstColor,
    phase: seededNoise(seed, 3) * FULL_TURN,
  };
}

type LeafPlace = { angle: number; moment: number; size: number; x: number; y: number };
