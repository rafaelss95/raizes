import type { TreeShapes } from '#source/client/design-system/timeline/timeline-tree';
import { groupedBy } from '#source/client/family/grouped';
import { timelineTree } from '#source/client/scenes/timeline/timeline-tree';
import { drawnSpray } from '#source/client/tree/leaf-spray';
import { treeInks } from '#source/client/tree/tree-ink';

const ROOM_BELOW = 60;

export function treeShapes(width: number, ground: number, treeHeight: number): TreeShapes {
  const { limbs, rootPaths, sprays, trunkPath } = timelineTree(width, ground, treeInks);
  return {
    height: treeHeight + ROOM_BELOW,
    ink: treeInks.limb,
    limbs: [...groupedBy(limbs, ({ level }) => level)].map(([level, grownLimbs]) => ({
      level,
      path: grownLimbs.map(({ path }) => path).join(''),
    })),
    roots: rootPaths.join(''),
    sprays: sprays.map(({ level, origin: { x, y }, spray }) => {
      const { leaves, stemPath } = drawnSpray(spray);
      return { leaves, level, name: spray.seed, stem: stemPath, x, y };
    }),
    trunk: trunkPath,
    width,
  };
}
