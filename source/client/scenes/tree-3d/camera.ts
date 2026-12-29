import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import type { Vector } from '#source/client/scenes/tree-3d/vectors';
import { upward } from '#source/client/scenes/tree-3d/tree-limbs';
import { added, blended, crossed, dotProduct, unit } from '#source/client/scenes/tree-3d/vectors';

const FARTHEST_DEPTH = 70;
const LOWEST_EYE = 0.22;
const NEAREST_DEPTH = 0.08;
const VIEW_ANGLE = 0.8;
export const HALF_VIEW_TANGENT = Math.tan(VIEW_ANGLE / 2);
export const openingCamera: Camera = {
  distance: 3.1,
  rise: 0.06,
  target: { x: 0, y: 0.5, z: 0 },
  turn: -1.25,
};

export function cameraBetween(first: Camera, second: Camera, progress: number): Camera {
  const start = Math.log(first.distance);
  return {
    distance: Math.exp(start + (Math.log(second.distance) - start) * progress),
    rise: first.rise + (second.rise - first.rise) * progress,
    target: blended(first.target, second.target, progress),
    turn: first.turn + (second.turn - first.turn) * progress,
  };
}

export function cameraView({ distance, rise, target, turn }: Camera, aspect: number): CameraView {
  const place = added(target, {
    x: Math.sin(turn) * Math.cos(rise) * distance,
    y: Math.sin(rise) * distance,
    z: Math.cos(turn) * Math.cos(rise) * distance,
  });
  const eye = { ...place, y: Math.max(LOWEST_EYE, place.y) };
  const front = unit(added(target, eye, -1));
  const right = unit(crossed(front, upward));
  const up = crossed(right, front);
  const reach = [HALF_VIEW_TANGENT * aspect, HALF_VIEW_TANGENT] as const;
  return {
    eye,
    front,
    projection: projectionOf({ eye, front, right, up }, reach),
    reach,
    right,
    up,
  };
}

export function nearestAngle(from: number, to: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function onScreen(projection: Float32Array, { x, y, z }: Vector, screen: Size): ScreenPoint {
  const row = (offset: number): number =>
    (projection[offset] ?? 0) * x +
    (projection[offset + 4] ?? 0) * y +
    (projection[offset + 8] ?? 0) * z +
    (projection[offset + 12] ?? 0);
  const depth = row(3);
  return {
    depth,
    x: ((row(0) / depth) * 0.5 + 0.5) * screen.width,
    y: (0.5 - (row(1) / depth) * 0.5) * screen.height,
  };
}

export function wholeDistance({ canopyWidth, topEdge }: Tree3D, { height, width }: Size): number {
  return Math.max(
    ((topEdge + 1.2) * 0.62) / HALF_VIEW_TANGENT,
    (canopyWidth + 0.1) / Math.tan(Math.atan(HALF_VIEW_TANGENT * (width / height))),
  );
}

export function wholeView(tree: Tree3D, screen: Size): Omit<Camera, 'turn'> {
  return {
    distance: wholeDistance(tree, screen),
    rise: 0.1,
    target: { x: 0, y: tree.topEdge * 0.47, z: 0 },
  };
}

function projectionOf({ eye, front, right, up }: Axes, [reachX, reachY]: Reach): Float32Array {
  const scaleX = 1 / reachX;
  const scaleY = 1 / reachY;
  const depthRange = NEAREST_DEPTH - FARTHEST_DEPTH;
  const depthScale = (FARTHEST_DEPTH + NEAREST_DEPTH) / depthRange;
  const depthOffset = (2 * FARTHEST_DEPTH * NEAREST_DEPTH) / depthRange;
  const column = (axis: keyof Vector): ReadonlyArray<number> => [
    right[axis] * scaleX,
    up[axis] * scaleY,
    -front[axis] * depthScale,
    front[axis],
  ];
  const distance = dotProduct(front, eye);
  return new Float32Array(
    [
      column('x'),
      column('y'),
      column('z'),
      [
        -dotProduct(right, eye) * scaleX,
        -dotProduct(up, eye) * scaleY,
        distance * depthScale + depthOffset,
        -distance,
      ],
    ].flat(),
  );
}

type Axes = { eye: Vector; front: Vector; right: Vector; up: Vector };

export type Camera = { distance: number; rise: number; target: Vector; turn: number };

export type CameraView = Axes & Projection;

type Projection = { projection: Float32Array; reach: Reach };

type Reach = readonly [number, number];

export type ScreenPoint = { depth: number; x: number; y: number };

export type Size = { height: number; width: number };
