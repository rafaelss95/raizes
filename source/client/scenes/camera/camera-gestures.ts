import type { Box } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { Camera, PlacedCamera } from '#source/client/scenes/camera/camera';
import { clamp } from '#source/client/motion/easing';

const CLOSEST_FINGERS_IN_PIXELS = 4;
const LONGEST_WHEEL_STEP = 120;
const TAP_REACH_IN_PIXELS = 6;
const WHEEL_SPEED = 0.0022;

export function addCameraGestures(canvas: HTMLCanvasElement, scene: GestureScene): void {
  const fingers = new Map<number, Point>();
  let reach = 0;
  canvas.addEventListener('pointerdown', (event) => {
    if (fingers.size === 0) {
      reach = 0;
    }
    fingers.set(event.pointerId, pointOf(canvas, event));
    capturePointer(canvas, event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const before = fingers.get(event.pointerId);
    if (before == null) {
      return;
    }
    const now = pointOf(canvas, event);
    reach += distanceBetween(now, before);
    if (reach < TAP_REACH_IN_PIXELS) {
      return;
    }
    const other = otherFinger(fingers, event.pointerId);
    moveCamera(canvas, scene, { before, now, other });
    fingers.set(event.pointerId, now);
  });
  canvas.addEventListener('pointerup', (event) => {
    const point = fingers.get(event.pointerId);
    fingers.delete(event.pointerId);
    if (point != null && reach < TAP_REACH_IN_PIXELS && fingers.size === 0) {
      scene.tap(point);
    }
  });
  canvas.addEventListener('pointercancel', (event) => {
    fingers.delete(event.pointerId);
  });
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const step = clamp(event.deltaY, -LONGEST_WHEEL_STEP, LONGEST_WHEEL_STEP);
      enlarge(canvas, scene, {
        factor: Math.exp(step * WHEEL_SPEED),
        point: pointOf(canvas, event),
      });
    },
    { passive: false },
  );
}

export function boundedCamera(
  camera: Camera,
  { box: [startX, startY, endX, endY], maximumWidth, minimumWidth }: CameraLimits,
): Camera {
  return {
    width: clamp(camera.width, minimumWidth, maximumWidth),
    x: clamp(camera.x, startX, endX),
    y: clamp(camera.y, startY, endY),
  };
}

export function draggedCamera(camera: Camera, { before, now, screenWidth }: Drag): Camera {
  const scale = screenWidth / camera.width;
  return {
    width: camera.width,
    x: camera.x - (now.x - before.x) / scale,
    y: camera.y - (now.y - before.y) / scale,
  };
}

export function enlargedCamera(
  camera: PlacedCamera,
  { factor, limits, point, screenWidth }: Enlargement,
): Camera {
  const width = clamp(camera.width * factor, limits.minimumWidth, limits.maximumWidth);
  const oldScale = screenWidth / camera.width;
  const newScale = screenWidth / width;
  const deltaX = point.x - screenWidth / 2;
  const deltaY = point.y - camera.middle;
  return {
    width,
    x: camera.x + deltaX / oldScale - deltaX / newScale,
    y: camera.y + deltaY / oldScale - deltaY / newScale,
  };
}

function capturePointer(canvas: HTMLCanvasElement, pointerId: number): boolean {
  try {
    canvas.setPointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

function distanceBetween(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function enlarge(canvas: HTMLCanvasElement, scene: GestureScene, { factor, point }: Zoom): void {
  const camera = scene.camera();
  const limits = scene.limits();
  if (camera != null && limits != null) {
    const enlargement = { factor, limits, point, screenWidth: canvas.clientWidth };
    scene.change(boundedCamera(enlargedCamera(camera, enlargement), limits));
  }
}

function middleOf(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function moveCamera(
  canvas: HTMLCanvasElement,
  scene: GestureScene,
  { before, now, other }: FingerMove,
): void {
  if (other != null) {
    const distance = distanceBetween(now, other);
    if (distance > CLOSEST_FINGERS_IN_PIXELS) {
      const factor = distanceBetween(before, other) / distance;
      enlarge(canvas, scene, { factor, point: middleOf(now, other) });
    }
    return;
  }
  const camera = scene.camera();
  const limits = scene.limits();
  if (camera != null && limits != null) {
    const dragged = draggedCamera(camera, { before, now, screenWidth: canvas.clientWidth });
    scene.change(boundedCamera(dragged, limits));
  }
}

function otherFinger(fingers: ReadonlyMap<number, Point>, pointerId: number): Point | null {
  for (const [id, point] of fingers) {
    if (id !== pointerId) {
      return point;
    }
  }
  return null;
}

function pointOf(canvas: HTMLCanvasElement, event: MouseEvent): Point {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

export type CameraLimits = { box: Box; maximumWidth: number; minimumWidth: number };

export type Drag = { before: Point; now: Point; screenWidth: number };

export type Enlargement = {
  factor: number;
  limits: CameraLimits;
  point: Point;
  screenWidth: number;
};

type FingerMove = { before: Point; now: Point; other: Point | null };

export type GestureScene = {
  camera: () => PlacedCamera | null;
  change: (camera: Camera) => void;
  limits: () => CameraLimits | null;
  tap: (point: Point) => void;
};

type Zoom = { factor: number; point: Point };
