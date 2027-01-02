import type { Point } from '#source/client/motion/curves';
import type { PlacedPerson } from '#source/client/scenes/opening/opening-placement';
import type { LimbChild, StageSpace } from '#source/client/scenes/opening/opening-types';
import { clamp } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { greatest, least } from '#source/domain/extremes';

const MOST_STRETCHED_RATIO = 4;
const HIGH_LEVEL_HEIGHT_IN_PIXELS = 72;
const WIDEST_CROWN = 0.8;
export const SIDE_MARGIN_IN_PIXELS = 46;
const levelHeights = [0, 146, 256, 356, 448, 534, 616] as const;

export function scenePoints(
  people: ReadonlyArray<PlacedPerson>,
  depth: number,
  stage: StageSpace,
): ReadonlyArray<LimbChild> {
  const positionsX = people.map(({ x }) => x);
  const left = least(positionsX);
  const right = greatest(positionsX);
  const sceneWidth = right - left + SIDE_MARGIN_IN_PIXELS * 2;
  const sceneHeight = heightOf(depth) + 116;
  const shape = (stage.height - stage.top - stage.footer) / (stage.width - 12);
  const gap = (shape * sceneWidth) / sceneHeight;
  const halfCrown = Math.min(
    sceneHeight / shape / 2 - SIDE_MARGIN_IN_PIXELS,
    sceneHeight * WIDEST_CROWN,
  );
  const stretch = { x: clamp(1 / gap, 1, 1.8), y: depth > 1 ? clamp(gap, 1, 1.42) : 1 };
  return people.map(({ id, level, x }) => {
    const sway = level === 0 ? 0 : (seededNoise(id, 5) - 0.5) * 18;
    const height = sway - heightOf(level);
    const point =
      gap > MOST_STRETCHED_RATIO
        ? crownPoint(x / (x < 0 ? -left : right), height, { halfCrown, rise: level / depth })
        : { x: x * stretch.x, y: height * stretch.y };
    return { level, ...point };
  });
}

function crownPoint(place: number, height: number, { halfCrown, rise }: Crown): Point {
  const openness = 0.3 + 0.7 * Math.sin((Math.min(1, rise / 0.6) * Math.PI) / 2);
  return { x: place * halfCrown * openness, y: height * (1 - 0.3 * place ** 2) };
}

function heightOf(level: number): number {
  const last = levelHeights.length - 1;
  return levelHeights[level] ?? 616 + (level - last) * HIGH_LEVEL_HEIGHT_IN_PIXELS;
}

type Crown = { halfCrown: number; rise: number };
