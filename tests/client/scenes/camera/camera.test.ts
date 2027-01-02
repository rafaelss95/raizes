import { expect, test } from 'vitest';
import { fitToScreen, interpolateCamera } from '#source/client/scenes/camera/camera';
import { advancedFlight } from '#source/client/scenes/camera/camera-flight';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';

const near = { width: 10, x: 0, y: 0 } as const;

test('fits a box by the side that needs more room', () => {
  const screen = { height: 100, width: 200 };
  expect(fitToScreen([0, 0, 100, 10], screen, 1)).toStrictEqual({ width: 100, x: 50, y: 5 });
  expect(fitToScreen([0, 0, 10, 100], screen, 1)).toStrictEqual({ width: 200, x: 5, y: 50 });
});

test('pulls back in the middle of a long move', () => {
  const far = { width: 10, x: 100, y: 0 };
  const middle = interpolateCamera(near, far, 0.5);
  expect(middle.x).toBe(50);
  expect(middle.width).toBeCloseTo(125);
  expect(interpolateCamera(near, far, 1).width).toBeCloseTo(10);
});

test('ends a flight at its destination', () => {
  const to = { width: 10, x: 1, y: 0 };
  const start = advancedFlight({ from: near, progress: 0, to }, 500, 100);
  expect(start.flight?.progress).toBe(0.5);
  const end = advancedFlight({ from: near, progress: 0.6, to }, 50, 100);
  expect(end.flight).toBeNull();
  expect(end.camera.x).toBe(1);
});

test('lowers the sharpness after six slow frames', () => {
  let pace = { sharpness: 2, slowFrameCount: 0 };
  for (let index = 0; index < 6; index += 1) {
    pace = adjustedPace(pace, 40);
  }
  expect(pace).toStrictEqual({ sharpness: 1.5, slowFrameCount: 0 });
  expect(adjustedPace({ sharpness: 1, slowFrameCount: 9 }, 40).sharpness).toBe(1);
  expect(adjustedPace({ sharpness: 2, slowFrameCount: 3 }, 16).slowFrameCount).toBe(2);
});

test('keeps the film steady after a pause', () => {
  expect(filmSeconds(10)).toBe(0.01);
  expect(filmSeconds(5000)).toBe(0.05);
  expect(filmSeconds(-5)).toBe(0);
});
