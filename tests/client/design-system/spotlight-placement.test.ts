import { expect, test } from 'vitest';
import {
  approachedBox,
  isInsideBox,
  lightBox,
  notePlace,
  NoteSide,
} from '#source/client/design-system/spotlight-placement';

const HALF = 0.5;
const LONG_TIME_IN_MILLISECONDS = 5000;
const SHARE_IN_A_MOMENT = 0.632;
const SHORT_TIME_IN_MILLISECONDS = 90;
const area = { bottom: 652, left: 12, right: 378, top: 12 };
const note = { height: 180, width: 320 };

test.each([
  { light: { bottom: 52, left: 250, right: 298, top: 4 }, place: 'the header', side: 'below' },
  { light: { bottom: 545, left: 164, right: 248, top: 417 }, place: 'the root', side: 'above' },
])('puts the note $side the light on $place, inside the screen', ({ light, side }) => {
  const place = notePlace({ area, light, note });
  expect(place.side).toBe(side);
  expect(place.left).toBeGreaterThanOrEqual(area.left);
  expect(place.left + note.width).toBeLessThanOrEqual(area.right);
  expect(place.left + place.pointer).toBe((light.left + light.right) * HALF);
});

test.each([
  { left: 240, light: { bottom: 250, left: 144, right: 224, top: 130 }, side: 'right' },
  { left: 264, light: { bottom: 250, left: 600, right: 680, top: 130 }, side: 'left' },
])('puts the note on the $side on a short screen', ({ left, light }) => {
  const short = { bottom: 328, left: 12, right: 738, top: 12 };
  expect(notePlace({ area: short, light, note })).toMatchObject({ left, side: NoteSide.BESIDE });
});

test.each([
  { light: { bottom: 200, left: 60, right: 330, top: 60 }, top: 148, where: 'low' },
  { light: { bottom: 300, left: 60, right: 330, top: 160 }, top: 12, where: 'high' },
])('puts the note $where when no side has room', ({ light, top }) => {
  const small = { bottom: 328, left: 12, right: 378, top: 12 };
  expect(notePlace({ area: small, light, note })).toMatchObject({ side: NoteSide.OVER, top });
});

test('keeps the light on the screen', () => {
  const target = { bottom: 900, left: -20, right: 60, top: 700 };
  const light = lightBox(target, { height: 800, width: 390 });
  expect(light).toStrictEqual({ bottom: 796, left: 4, right: 66, top: 694 });
  expect(isInsideBox(light, { bottom: 800, left: 0, right: 390, top: 0 })).toBe(true);
  expect(isInsideBox(target, { bottom: 800, left: 0, right: 390, top: 0 })).toBe(false);
});

test('moves the light most of the way in a moment and stops at its place', () => {
  const start = { bottom: 600, left: 0, right: 400, top: 0 };
  const goal = { bottom: 300, left: 100, right: 200, top: 200 };
  const moved = approachedBox(start, goal, SHORT_TIME_IN_MILLISECONDS).left;
  expect(moved / goal.left).toBeCloseTo(SHARE_IN_A_MOMENT);
  expect(approachedBox(start, goal, LONG_TIME_IN_MILLISECONDS)).toBe(goal);
});
