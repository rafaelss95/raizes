import { clamp } from '#source/client/motion/easing';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';

const LONGEST_DESCENT_IN_SECONDS = 2.8;
const LONGEST_GROWTH_IN_SECONDS = 7.5;

export function birthTimeAt(depth: number, level: number): number {
  const { beginning, generation } = openingDurations;
  const stepCount = depth - 1;
  if (stepCount * generation <= LONGEST_GROWTH_IN_SECONDS) {
    return beginning + (level - 1) * generation;
  }
  return beginning + LONGEST_GROWTH_IN_SECONDS * ((level - 1) / stepCount) ** hurryOf(stepCount);
}

export function descentPace(depth: number): number {
  return Math.min(openingDurations.descent, LONGEST_DESCENT_IN_SECONDS / Math.max(1, depth));
}

export function growthPace(depth: number, level: number): number {
  return level < depth
    ? birthTimeAt(depth, level + 1) - birthTimeAt(depth, level)
    : openingDurations.generation;
}

export function grownLevels(depth: number, time: number): number {
  const { beginning, generation } = openingDurations;
  const elapsed = time - beginning;
  const stepCount = depth - 1;
  if (elapsed <= 0 || stepCount * generation <= LONGEST_GROWTH_IN_SECONDS) {
    return clamp(elapsed / generation, 0, depth);
  }
  const grown = (elapsed / LONGEST_GROWTH_IN_SECONDS) ** (1 / hurryOf(stepCount));
  return clamp(grown * stepCount, 0, depth);
}

function hurryOf(stepCount: number): number {
  return Math.log(LONGEST_GROWTH_IN_SECONDS / openingDurations.generation) / Math.log(stepCount);
}
