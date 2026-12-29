import { isNight } from '#source/client/scenes/timeline/fireflies';
import { unit, valuesOf } from '#source/client/scenes/tree-3d/vectors';

const twilightHours = new Set([5, 17]);
export const skies = {
  day: {
    above: [0.5, 0.7, 0.82],
    ambientLight: [0.62, 0.68, 0.66],
    below: [0.93, 0.9, 0.8],
    ground: [0.36, 0.46, 0.3],
    groundShade: 0.62,
    starlight: 0,
    sun: [1.05, 0.97, 0.8],
    sunDirection: valuesOf(unit({ x: 0.5, y: 0.8, z: 0.42 })),
    warmth: 0.12,
  },
  night: {
    above: [0.018, 0.04, 0.05],
    ambientLight: [0.34, 0.44, 0.45],
    below: [0.1, 0.17, 0.155],
    ground: [0.055, 0.105, 0.085],
    groundShade: 0.45,
    starlight: 1,
    sun: [0.66, 0.82, 0.88],
    sunDirection: valuesOf(unit({ x: -0.55, y: 0.62, z: 0.42 })),
    warmth: 1,
  },
  twilight: {
    above: [0.17, 0.22, 0.36],
    ambientLight: [0.4, 0.38, 0.42],
    below: [0.95, 0.62, 0.38],
    ground: [0.19, 0.2, 0.14],
    groundShade: 0.62,
    starlight: 0.25,
    sun: [1.15, 0.7, 0.42],
    sunDirection: valuesOf(unit({ x: -0.8, y: 0.26, z: -0.35 })),
    warmth: 0.55,
  },
} satisfies Record<string, Sky>;

export function skyAt(moment: Date): Sky {
  if (isNight(moment)) {
    return skies.night;
  }
  return twilightHours.has(moment.getHours()) ? skies.twilight : skies.day;
}

export type Sky = {
  above: Color;
  ambientLight: Color;
  below: Color;
  ground: Color;
  groundShade: number;
  starlight: number;
  sun: Color;
  sunDirection: Color;
  warmth: number;
};

type Color = readonly [number, number, number];
