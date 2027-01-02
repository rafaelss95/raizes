import { inRem } from '#source/client/page/text-scale';

const PETAL_MILLISECONDS = 90;
const BLOOM_START_MILLISECONDS = 260;
const bloomPlaces = [
  { size: 19, x: '0%', y: inRem(9) },
  { size: 14, x: '11%', y: inRem(-1) },
  { size: 10, x: '24%', y: inRem(-5) },
  { size: 17, x: '100%', y: inRem(7) },
  { size: 15, x: '88%', y: inRem(-2) },
  { size: 10, x: '75%', y: inRem(-6) },
  { size: 11, x: '-4%', y: inRem(31) },
  { size: 12, x: '104%', y: inRem(29) },
];
export const bloomFlowers: ReadonlyArray<FlowerPlace> = bloomPlaces.map(
  ({ size, x, y }, index) => ({
    moment: BLOOM_START_MILLISECONDS + index * PETAL_MILLISECONDS,
    size,
    x,
    y,
  }),
);

export type FlowerPlace = { moment: number; size: number; x: string; y: string };
