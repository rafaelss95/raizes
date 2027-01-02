import { expect, test } from 'vitest';
import { springState } from '#source/client/design-system/spring';

const spring = { duration: 800, goal: 100, start: 20, velocity: 0.4 };

test('starts from the place and the speed of before', () => {
  const { goal, start, velocity } = spring;
  const first = springState(spring, 0);
  const next = springState(spring, 1);
  expect(first.value).toBeCloseTo(start);
  expect(first.velocity).toBeCloseTo(velocity);
  expect(next.value).toBeGreaterThan(start);
  expect(next.value).toBeLessThan(goal);
});

test('rests at the goal', () => {
  const { duration, goal } = spring;
  expect(springState(spring, duration - 1).value).toBeCloseTo(goal, 0);
  expect(springState(spring, duration)).toStrictEqual({ value: goal, velocity: 0 });
});
