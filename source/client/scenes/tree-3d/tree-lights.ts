import type { Limb, Tree3D, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import type { Vector } from '#source/client/scenes/tree-3d/vectors';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { GLOW_LIMIT } from '#source/client/scenes/tree-3d/graphics';
import { flexibilityAt } from '#source/client/scenes/tree-3d/tree-leaves';
import { FULL_TURN } from '#source/client/scenes/tree-3d/tree-limbs';
import { curvePoint, valuesOf } from '#source/client/scenes/tree-3d/vectors';

const FAINTEST = 0.003;
const FIREFLY_WARMTH = 0.3;
const SAP_STEP_COUNT = 7;

export function treeLights(scene: LitScene): ReadonlyArray<number> {
  const { chosen, clock, growth, tree, warmth } = scene;
  const lights = [
    tree.people.map((person, index) => personLight(person, index, scene)),
    (chosen?.path ?? []).flatMap((limb, index) => sapLights(limb, index, clock)),
    growth < tree.growthEnd ? tree.limbs.map((limb) => growingLight(limb, growth)) : [],
    warmth > FIREFLY_WARMTH ? firefliesOf(scene) : [],
  ].flat();
  const visible = lights.filter((light) => light != null && light.strength > FAINTEST);
  return visible.slice(0, GLOW_LIMIT).flatMap((light) => (light == null ? [] : lightValues(light)));
}

export function windAt({ x, y, z }: Vector, flexibility: number, clock: number): Vector {
  const reach = flexibility * 0.035;
  const sway = Math.sin(clock * 0.9 + x * 0.7 + y * 0.5) + 0.4 * Math.sin(clock * 2.1 + z);
  return {
    x: x + sway * reach,
    y: y + 0.25 * Math.sin(clock * 1.3 + x) * reach,
    z: z + Math.cos(clock * 0.7 + z * 0.8 + y * 0.3) * reach,
  };
}

function firefliesOf(scene: LitScene): ReadonlyArray<Light> {
  return Array.from({ length: 46 }, (_empty, index) => fireflyLight(index, scene));
}

function fireflyLight(index: number, { clock, growth, tree, warmth }: LitScene): Light {
  const noise = (position: number): number => seededNoise(`v3${index}`, position);
  const angle = noise(1) * FULL_TURN + clock * 0.05 * (noise(2) - 0.5) * 4;
  const radius = 1 + noise(3) * 5.2;
  const blink = Math.max(0, Math.sin(clock * (0.7 + noise(5)) + index * 1.7)) ** 2;
  return {
    color: [1, 0.86, 0.42],
    point: {
      x: Math.cos(angle) * radius + Math.sin(clock * 0.5 + index) * 0.4,
      y: 0.4 + noise(4) * (tree.topEdge - 0.2) + Math.sin(clock * 0.37 + index * 2) * 0.35,
      z: Math.sin(angle) * radius + Math.cos(clock * 0.43 + index) * 0.4,
    },
    size: 0.2,
    strength: smoothStep(growth / tree.growthEnd) * warmth * blink,
  };
}

function growingLight(limb: Limb, growth: number): Light | null {
  const progress = (growth - limb.startTime) / (limb.endTime - limb.startTime);
  return progress > 0 && progress < 1 && limb.startRadius > 0.03
    ? {
        color: [1, 0.78, 0.4],
        point: curvePoint(limb.curve, progress),
        size: 0.5,
        strength: 0.9 * Math.sin(progress * 3.14),
      }
    : null;
}

function lightValues({ color, point, size, strength }: Light): ReadonlyArray<number> {
  return [valuesOf(point), color, [strength, size]].flat();
}

function personLight(
  { isSmaller, position, time }: TreePerson,
  index: number,
  { clock, growth, warmth }: LitScene,
): Light | null {
  const progress = clamp((growth - time) / 0.8);
  if (progress <= 0) {
    return null;
  }
  const flicker = 0.88 + 0.12 * Math.sin(clock * 1.7 + index);
  const birth = progress < 1 ? (1 - progress) * 0.9 : 0;
  return {
    color: [1, 0.74, 0.38],
    point: windAt(position, flexibilityAt(position), clock),
    size: isSmaller ? 0.95 : 1.5,
    strength: (0.16 + 0.5 * warmth) * progress * flicker * (isSmaller ? 0.55 : 1) + birth,
  };
}

function sapLights({ curve }: Limb, index: number, clock: number): ReadonlyArray<Light> {
  return Array.from({ length: SAP_STEP_COUNT + 1 }, (_empty, step) => {
    const progress = step / SAP_STEP_COUNT;
    const wave = 0.5 + 0.5 * Math.sin((index + progress) * 5.2 - clock * 6);
    const point = curvePoint(curve, progress);
    return {
      color: [1, 0.8, 0.42],
      point: windAt(point, flexibilityAt(point), clock),
      size: 0.42,
      strength: 0.85 * (0.22 + 0.78 * wave ** 3),
    };
  });
}

type Light = {
  color: readonly [number, number, number];
  point: Vector;
  size: number;
  strength: number;
};

type LitScene = {
  chosen: TreePerson | null;
  clock: number;
  growth: number;
  tree: Tree3D;
  warmth: number;
};
