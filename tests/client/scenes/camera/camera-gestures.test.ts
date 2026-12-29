import { expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import type { Camera } from '#source/client/scenes/camera/camera';
import { elementOf } from '#source/client/page/dom';
import {
  addCameraGestures,
  boundedCamera,
  draggedCamera,
  enlargedCamera,
} from '#source/client/scenes/camera/camera-gestures';
import { canvasOf } from '#source/client/scenes/camera/canvas-frame';
import { pageCanvas, showFakePage } from '#tests/client/scenes/fakes/fake-page';

const limits = { box: [0, 0, 100, 100], maximumWidth: 200, minimumWidth: 10 } as const;

test('keeps the camera inside its limits', () => {
  expect(boundedCamera({ width: 500, x: -5, y: 120 }, limits)).toStrictEqual({
    width: 200,
    x: 0,
    y: 100,
  });
});

test('drags the drawing with the finger', () => {
  const drag = { before: { x: 0, y: 0 }, now: { x: 20, y: -10 }, screenWidth: 200 };
  expect(draggedCamera({ width: 100, x: 50, y: 50 }, drag)).toStrictEqual({
    width: 100,
    x: 40,
    y: 55,
  });
});

test('enlarges around the finger', () => {
  const camera = { middle: 50, width: 100, x: 50, y: 50 };
  const enlargement = { factor: 0.5, limits, point: { x: 200, y: 50 }, screenWidth: 200 };
  expect(enlargedCamera(camera, enlargement)).toStrictEqual({ width: 50, x: 75, y: 50 });
  expect(enlargedCamera(camera, { ...enlargement, factor: 0.001 }).width).toBe(10);
});

test('tells a tap from a drag', () => {
  showFakePage();
  const canvas = pageCanvas('journey');
  const change = vi.fn<(camera: Camera) => void>();
  const tap = vi.fn<(point: Point) => void>();
  const camera = { middle: 300, width: 100, x: 50, y: 50 };
  addCameraGestures(canvasOf(elementOf('journey', HTMLElement)), {
    camera: () => camera,
    change,
    limits: () => limits,
    tap,
  });
  canvas.fire('pointermove', { clientX: 1, clientY: 1, pointerId: 1 });
  canvas.fire('pointerdown', { clientX: 10, clientY: 10, pointerId: -1 });
  canvas.fire('pointermove', { clientX: 12, clientY: 10, pointerId: -1 });
  canvas.fire('pointerup', { pointerId: -1 });
  expect(tap).toHaveBeenCalledExactlyOnceWith({ x: 10, y: 10 });
  expect(change).not.toHaveBeenCalled();
  canvas.fire('pointerdown', { clientX: 0, clientY: 0, pointerId: 1 });
  canvas.fire('pointermove', { clientX: 100, clientY: 0, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
  expect(tap).toHaveBeenCalledOnce();
  expect(change).toHaveBeenCalledExactlyOnceWith({ width: 100, x: 40, y: 50 });
});

test('keeps a tap that trembles less than a drag', () => {
  showFakePage();
  const canvas = pageCanvas('journey');
  const change = vi.fn<(camera: Camera) => void>();
  const tap = vi.fn<(point: Point) => void>();
  addCameraGestures(canvasOf(elementOf('journey', HTMLElement)), {
    camera: () => ({ middle: 300, width: 100, x: 50, y: 50 }),
    change,
    limits: () => limits,
    tap,
  });
  canvas.fire('pointerdown', { clientX: 100, clientY: 0, pointerId: 1 });
  for (const clientX of [101, 102, 103, 104]) {
    canvas.fire('pointermove', { clientX, clientY: 0, pointerId: 1 });
  }
  canvas.fire('pointerup', { pointerId: 1 });
  expect(tap).toHaveBeenCalledExactlyOnceWith({ x: 100, y: 0 });
  expect(change).not.toHaveBeenCalled();
});

test('enlarges with two fingers', () => {
  showFakePage();
  const canvas = pageCanvas('journey');
  const change = vi.fn<(camera: Camera) => void>();
  addCameraGestures(canvasOf(elementOf('journey', HTMLElement)), {
    camera: () => ({ middle: 300, width: 100, x: 50, y: 50 }),
    change,
    limits: () => limits,
    tap: vi.fn<(point: Point) => void>(),
  });
  canvas.fire('pointerdown', { clientX: 400, clientY: 300, pointerId: 1 });
  canvas.fire('pointerdown', { clientX: 500, clientY: 300, pointerId: 2 });
  canvas.fire('pointermove', { clientX: 600, clientY: 300, pointerId: 2 });
  expect(change).toHaveBeenCalledExactlyOnceWith({ width: 50, x: 45, y: 50 });
  canvas.fire('pointermove', { clientX: 400, clientY: 300, pointerId: 2 });
  canvas.fire('pointercancel', { pointerId: 2 });
  expect(change).toHaveBeenCalledOnce();
});
