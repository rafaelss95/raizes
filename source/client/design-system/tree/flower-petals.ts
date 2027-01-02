const FULL_TURN_IN_DEGREES = 360;
const PETAL_COUNT = 5;
export const PETAL_PATH =
  'M0 .6C-3.600 -1 -4.200 -5.600 -1.900 -7.100C-.9 -7.700 -.5 -6.900 0 -6.900C.5 -6.900 .9 -7.700 1.900 -7.100C4.200 -5.600 3.600 -1 0 .6Z';
export const petalAngles = Array.from(
  { length: PETAL_COUNT },
  (_value, index) => (index * FULL_TURN_IN_DEGREES) / PETAL_COUNT,
);
