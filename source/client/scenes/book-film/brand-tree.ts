import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { SapMap } from '#source/client/scenes/book-film/sap-map';
import { clamp } from '#source/client/motion/easing';
import { createdSapMap, MAP_SIDE, TREE_SIDE } from '#source/client/scenes/book-film/sap-map';

const CROWN_REACH = 1.12;
const NUMBER_PATTERN = /-?[\d.]+/gu;
const shared: SharedTree = { tree: null };

export function brandTree(): BrandTree {
  shared.tree ??= createdTree();
  return shared.tree;
}

export function fillEmblem(context: CanvasRenderingContext2D, { leaves, limbs }: BrandTree): void {
  context.fill(limbs);
  for (const { path } of leaves) {
    context.fill(path);
  }
}

function brandPaths(part: string): ReadonlyArray<string> {
  const paths = document.querySelectorAll(`#brand-tree ${part} path`);
  return [...paths].map((path) => path.getAttribute('d') ?? '');
}

function createdTree(): BrandTree {
  const limbs = new Path2D(brandPaths('.trunk').join(''));
  const map = createdSapMap(limbs);
  const leaves = brandPaths('.foliage').map((path, index) => leafOf(path, index, map));
  return { leaves, limbs, map };
}

function leafOf(outline: string, index: number, { distances, longest }: SapMap): BrandLeaf {
  const numbers = (outline.match(NUMBER_PATTERN) ?? []).map((text) => numberFrom(text));
  const across = spanOf(numbers.filter((_item, position) => position % 2 === 0));
  const down = spanOf(numbers.filter((_item, position) => position % 2 === 1));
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
  const first = Math.min(...places);
  const last = Math.max(...places);
  return { length: last - first, middle: (first + last) / 2 };
}

export type BrandLeaf = {
  index: number;
  order: number;
  path: Path2D;
  size: number;
  x: number;
  y: number;
};

export type BrandTree = { leaves: ReadonlyArray<BrandLeaf>; limbs: Path2D; map: SapMap };

type SharedTree = { tree: BrandTree | null };

type Span = { length: number; middle: number };
