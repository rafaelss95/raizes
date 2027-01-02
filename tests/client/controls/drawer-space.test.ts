import { expect, test } from 'vitest';
import { freeTreeHeight } from '#source/client/controls/drawer-space';

test.each([
  { coveredHeight: 100, free: 400, treeHeight: 500 },
  { coveredHeight: 450, free: 200, treeHeight: 500 },
  { coveredHeight: 50, free: 150, treeHeight: 150 },
])('leaves room for the tree above the filters', ({ coveredHeight, free, treeHeight }) =>
  expect(freeTreeHeight(treeHeight, coveredHeight)).toBe(free),
);
