import type { PrintSheet } from '#source/client/scenes/print-tree/print-types';

const DASH_IN_MILLIMETERS = 2;
export const sampleSheet: PrintSheet = {
  background: '#ffffff',
  grid: { across: 1, down: 1 },
  height: 297,
  limit: null,
  personCount: 2,
  shapes: [
    { fill: '#102030', path: 'M0 0L10 0L10 10Z' },
    {
      dash: [DASH_IN_MILLIMETERS, 1],
      opacity: 0.5,
      path: 'M0 0L40 0',
      stroke: '#405060',
      width: 2,
    },
    { fill: '#102030', path: 'M0 0H4V4Z', place: { scale: 0.5, x: 20, y: 30 } },
    { path: '' },
  ],
  smallestText: 4,
  width: 594,
};
