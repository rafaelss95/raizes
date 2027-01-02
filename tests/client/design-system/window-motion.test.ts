import { mix } from 'motion/react';
import { expect, test } from 'vitest';
import { largeScreenMove, smallScreenMove } from '#source/client/design-system/window-motion';

const HALFWAY = 0.5;
const moves = [
  { halfway: 'translateY(0.5625rem) scale(0.98)', move: largeScreenMove },
  { halfway: 'translateY(50%)', move: smallScreenMove },
];

test.each(moves)('moves a window between two sizes that it can show: $halfway', (sample) => {
  const { rest, start } = sample.move;
  expect(mix(start, rest)(HALFWAY)).toBe(sample.halfway);
  expect(mix(start, rest)(1)).toBe(rest);
});
