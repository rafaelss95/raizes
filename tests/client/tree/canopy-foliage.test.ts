import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { drawnSprays, foliageHtml } from '#source/client/tree/canopy-foliage';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { LimbPart } from '#source/client/tree/canopy-types';
import { treeInks } from '#source/client/tree/tree-ink';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { sampleFamily } from '#tests/support/sample-family';

const MANY_LIMBS = 90;
const MOST_PARTS_FOR_EACH_SPRAY = 1;
const PART_PATTERN = /<[a-z]/gu;
const SPRAY_PATTERN = /class="spray"/gu;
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

function drawnFoliage(limbCount: number): string {
  const layout = layoutWithLimbs(limbCount);
  const placedById = new Map(layout.placedPeople.map((placed) => [placed.id, placed]));
  return foliageHtml(layout, placedById, treeInks);
}

function countOf(html: string, pattern: RegExp): number {
  return [...html.matchAll(pattern)].length;
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.view = ViewId.CANOPY;
  drawnFoliage(0);
});

test('keeps each spray of a small tree apart, so it can grow', () => {
  const html = drawnFoliage(1);
  expect(countOf(html, SPRAY_PATTERN)).toBe(drawnSprays().size);
});

test('draws a large tree with fewer parts than sprays', () => {
  const html = drawnFoliage(MANY_LIMBS);
  expect(countOf(html, SPRAY_PATTERN)).toBe(0);
  expect(countOf(html, PART_PATTERN) / drawnSprays().size).toBeLessThan(MOST_PARTS_FOR_EACH_SPRAY);
});

test('keeps apart only the new sprays of a large tree', () => {
  drawnFoliage(MANY_LIMBS);
  const before = drawnSprays().size;
  const html = drawnFoliage(MANY_LIMBS + 1);
  expect(countOf(html, SPRAY_PATTERN)).toBe(drawnSprays().size - before);
});
