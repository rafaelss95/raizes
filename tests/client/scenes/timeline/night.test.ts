import { expect, test } from 'vitest';
import { isNight } from '#source/client/scenes/timeline/night';

test.each([
  ['04:59', true],
  ['05:00', false],
  ['17:59', false],
  ['18:00', true],
])('at %s the night is %s', (hour, expected) =>
  expect(isNight(new Date(`2026-01-01T${hour}`))).toBe(expected),
);
