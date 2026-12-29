const SIDEWAYS_LIMIT = 0.92;
const DEPTH_AXIS: Vector = { x: 0, y: 0, z: 1 };
const WIDTH_AXIS: Vector = { x: 1, y: 0, z: 0 };

export function added(one: Vector, other: Vector, factor = 1): Vector {
  return { x: one.x + other.x * factor, y: one.y + other.y * factor, z: one.z + other.z * factor };
}

export function blended(one: Vector, other: Vector, progress: number): Vector {
  return {
    x: one.x + (other.x - one.x) * progress,
    y: one.y + (other.y - one.y) * progress,
    z: one.z + (other.z - one.z) * progress,
  };
}

export function crossed(one: Vector, other: Vector): Vector {
  return {
    x: one.y * other.z - one.z * other.y,
    y: one.z * other.x - one.x * other.z,
    z: one.x * other.y - one.y * other.x,
  };
}

export function curvePoint(curve: Curve, progress: number): Vector {
  const { end, firstControl, secondControl, start } = curve;
  const rest = 1 - progress;
  const startWeight = rest * rest * rest;
  const firstWeight = 3 * rest * rest * progress;
  const secondWeight = 3 * rest * progress * progress;
  const endWeight = progress * progress * progress;
  const along = (axis: keyof Vector): number =>
    start[axis] * startWeight +
    firstControl[axis] * firstWeight +
    secondControl[axis] * secondWeight +
    end[axis] * endWeight;
  return { x: along('x'), y: along('y'), z: along('z') };
}

export function distanceBetween(one: Vector, other: Vector): number {
  return lengthOf(added(one, other, -1));
}

export function dotProduct(one: Vector, other: Vector): number {
  return one.x * other.x + one.y * other.y + one.z * other.z;
}

export function perpendicular(direction: Vector, spin: number): Vector {
  const reference = Math.abs(direction.z) > SIDEWAYS_LIMIT ? WIDTH_AXIS : DEPTH_AXIS;
  const across = crossed(reference, direction);
  return rotated(unit(across), direction, spin);
}

export function rotated(vector: Vector, axis: Vector, angle: number): Vector {
  const cosine = Math.cos(angle);
  const turned = added(scaled(vector, cosine), crossed(axis, vector), Math.sin(angle));
  return added(turned, axis, dotProduct(axis, vector) * (1 - cosine));
}

export function scaled({ x, y, z }: Vector, factor: number): Vector {
  return { x: x * factor, y: y * factor, z: z * factor };
}

export function unit({ x, y, z }: Vector): Vector {
  const length = lengthOf({ x, y, z }) || 1;
  return { x: x / length, y: y / length, z: z / length };
}

export function valuesOf({ x, y, z }: Vector): readonly [number, number, number] {
  return [x, y, z];
}

function lengthOf({ x, y, z }: Vector): number {
  return Math.hypot(x, y, z);
}

export type Curve = { end: Vector; firstControl: Vector; secondControl: Vector; start: Vector };

export type Vector = { x: number; y: number; z: number };
