import type { SapMap } from '#source/client/scenes/book-film/sap-map';
import { brandDrawing } from '#source/client/design-system/brand-drawing';
import { clamp } from '#source/client/motion/easing';
import { outlinePoints } from '#source/client/scenes/book-film/outline-points';
import { createdSapMap, MAP_SIDE, TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import { greatest, least } from '#source/domain/extremes';

const CROWN_REACH = 1.12;
const shared: SharedTree = { emblem: null, tree: null };

export function brandEmblem(): BrandEmblem {
  shared.emblem ??= {
    leaves: brandDrawing.foliage.map((outline) => ({ path: new Path2D(outline) })),
    limbs: new Path2D(brandDrawing.trunk.join('')),
  };
  return shared.emblem;
}

export function brandTree(): BrandTree {
  shared.tree ??= createdTree();
  return shared.tree;
}

export function fillEmblem(
  context: CanvasRenderingContext2D,
  { leaves, limbs }: BrandEmblem,
): void {
  context.fill(limbs);
  for (const { path } of leaves) {
    context.fill(path);
  }
}

function createdTree(): BrandTree {
  const limbs = new Path2D(brandDrawing.trunk.join(''));
  const map = createdSapMap(limbs);
  const leaves = brandDrawing.foliage.map((path, index) => leafOf(path, index, map));
  return { leaves, limbs, map };
}

function leafOf(outline: string, index: number, { distances, longest }: SapMap): BrandLeaf {
  const points = outlinePoints(outline);
  const across = spanOf(points.map(({ x }) => x));
  const down = spanOf(points.map(({ y }) => y));
  const pixel = mapPixel(down.middle) * MAP_SIDE + mapPixel(across.middle);
  return {
    index,
    order: clamp((distances[pixel] ?? 0) / (longest * CROWN_REACH)),
    path: new Path2D(outline),
    size: Math.max(across.length, down.length),
    x: across.middle,
    y: down.middle,
  };
}

function mapPixel(place: number): number {
  return clamp(Math.round((place * MAP_SIDE) / TREE_SIDE), 0, MAP_SIDE - 1);
}

function spanOf(places: ReadonlyArray<number>): Span {
  const first = least(places);
  const last = greatest(places);
  return { length: last - first, middle: (first + last) / 2 };
}

export type BrandEmblem = { leaves: ReadonlyArray<EmblemLeaf>; limbs: Path2D };

export type BrandLeaf = {
  index: number;
  order: number;
  path: Path2D;
  size: number;
  x: number;
  y: number;
};

export type BrandTree = { leaves: ReadonlyArray<BrandLeaf>; limbs: Path2D; map: SapMap };

type EmblemLeaf = { path: Path2D };

type SharedTree = { emblem: BrandEmblem | null; tree: BrandTree | null };

type Span = { length: number; middle: number };
