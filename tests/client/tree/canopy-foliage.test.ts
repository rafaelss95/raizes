import { beforeEach, expect, test, vi } from 'vitest';
import type { Foliage } from '#source/client/tree/canopy-foliage';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { drawnSprays, foliage } from '#source/client/tree/canopy-foliage';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { LimbPart } from '#source/client/tree/canopy-types';
import { mergedLeaves } from '#source/client/tree/leaf-merging';
import { treeInks } from '#source/client/tree/tree-ink';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { sampleFamily } from '#tests/support/sample-family';

const MANY_LIMBS = 90;
const MOST_PARTS_FOR_EACH_SPRAY = 1;
const STEP_IN_PIXELS = 40;

function layoutWithLimbs(limbCount: number): CanopyLayout {
  const layout = canopyLayout('child', Reach.COMPLETE, ['lago', 'bosque']);
  const limbs = layout.limbs
    .slice(0, 1)
    .flatMap((limb) =>
      [...Array.from({ length: limbCount }).keys()].map((row) =>
        Object.assign(structuredClone(limb), {
          parentId: `parent-${row}`,
          part: LimbPart.BRANCH,
          points: [...Array.from({ length: 12 }).keys()].map((column) =>
            placeAt(column * STEP_IN_PIXELS, row),
          ),
        }),
      ),
    );
  return { ...layout, limbs };
}

function drawnFoliage(limbCount: number): Foliage {
  const layout = layoutWithLimbs(limbCount);
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return foliage(layout, placedById, treeInks);
}

function pathCount({ tiles }: Foliage): number {
  return tiles.flatMap(({ look }) => {
    const { leaves, stems, veins } = mergedLeaves(look.sprays);
    return [...leaves, stems, veins];
  }).length;
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.view = ViewId.CANOPY;
  drawnFoliage(0);
});

test('keeps each spray of a small tree apart, so it can grow', () =>
  expect(drawnFoliage(1).sprays).toHaveLength(drawnSprays().size));

test('draws a large tree with fewer parts than sprays', () => {
  const drawn = drawnFoliage(MANY_LIMBS);
  expect(drawn.sprays).toStrictEqual([]);
  expect(pathCount(drawn) / drawnSprays().size).toBeLessThan(MOST_PARTS_FOR_EACH_SPRAY);
});

test('keeps apart only the new sprays of a large tree', () => {
  drawnFoliage(MANY_LIMBS);
  const before = drawnSprays().size;
  const { sprays } = drawnFoliage(MANY_LIMBS + 1);
  expect(sprays).toHaveLength(drawnSprays().size - before);
});
