import type { SheetGrid } from '#source/client/scenes/print-tree/print-types';

const MOST_ACROSS = 12;
const MOST_DOWN = 6;
const poster = { height: 594, left: 34, right: 17, top: 19, width: 841 };
const title = { bottom: 276, middle: 102, width: 189 };
export const familyGrids: ReadonlyArray<SheetGrid> = Array.from(
  { length: MOST_ACROSS * MOST_DOWN },
  (_grid, index) => ({
    across: (index % MOST_ACROSS) + 1,
    down: Math.floor(index / MOST_ACROSS) + 1,
  }),
).toSorted((one, other) => one.across * one.down - other.across * other.down);

export function familyPaper(grid: SheetGrid): FamilyPaper {
  const width = poster.width * grid.across;
  return {
    grid,
    height: poster.height * grid.down,
    left: poster.left,
    right: width - poster.right,
    titleBottom: title.bottom,
    titleLeft: width - title.width,
    titleMiddle: width - title.middle,
    top: poster.top,
    width,
  };
}

export type FamilyPaper = {
  grid: SheetGrid;
  height: number;
  left: number;
  right: number;
  titleBottom: number;
  titleLeft: number;
  titleMiddle: number;
  top: number;
  width: number;
};
