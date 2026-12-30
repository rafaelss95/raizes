import type { BrandLeaf } from '#source/client/scenes/book-film/brand-tree';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { clamp, easeOut } from '#source/client/motion/easing';
import { Sprouts } from '#source/client/scenes/book-film/sprouts';
import { treeSheet } from '#source/client/scenes/book-film/tree-art';

export const GOLDEN_TURN = 0.618;
const LEAF_SECONDS = 1.3;
export const leafLooks = [
  {
    late: 0.02,
    mirror: -0.93,
    size: 1.7,
    stretch: 0.95,
    tones: ['#1f4a2c', '#28593a', '#6d5420', '#1b4128'],
    x: 772,
    y: 18,
  },
  {
    late: 0.07,
    mirror: 0.95,
    size: 1.6,
    stretch: 0.97,
    tones: ['#2f6b41', '#397a4a', '#a07a2c', '#2a6139'],
    x: 20,
    y: 10,
  },
  {
    late: 0,
    mirror: 1,
    size: 1.35,
    stretch: 1,
    tones: ['#4f9a5b', '#6bb06a', '#e0ab43', '#3f8850', '#8abf6c', '#f0c768'],
    x: 0,
    y: 0,
  },
] as const satisfies ReadonlyArray<LeafLook>;

export class LeafLayer {
  readonly sheet: Sheet;
  readonly #look: LeafLook;
  readonly #sprouts: Sprouts<ColoredLeaf>;

  constructor(leaves: ReadonlyArray<BrandLeaf>, look: LeafLook, side: number) {
    const depth = leafLooks.findIndex(({ x }) => x === look.x);
    this.#look = look;
    this.sheet = treeSheet(side);
    placeLayer(this.sheet.context, look);
    const items = leaves.map((leaf) => {
      const luck = (leaf.index * GOLDEN_TURN + depth * 0.3) % 1;
      const order = clamp(leaf.order * 0.92 + luck * 0.12 + look.late);
      const tone = look.tones[(leaf.index * (depth + 3)) % look.tones.length] ?? '';
      return { from: 0.42 + 0.54 * order, leaf, tone };
    });
    this.#sprouts = new Sprouts(items, LEAF_SECONDS, (item) => {
      drawLeaf(this.sheet.context, item, look.size);
    });
  }

  advance(growth: number, elapsed: number): void {
    this.#sprouts.advance(growth, elapsed);
  }

  drawYoung(context: CanvasRenderingContext2D): void {
    placeLayer(context, this.#look);
    for (const { age, item } of this.#sprouts.young) {
      drawLeaf(context, item, this.#look.size, easeOut(age));
    }
  }
}

function drawLeaf(
  context: CanvasRenderingContext2D,
  { leaf, tone }: ColoredLeaf,
  size: number,
  growth = 1,
): void {
  context.save();
  context.translate(leaf.x, leaf.y);
  context.rotate((growth - 1) * 0.9);
  context.scale(size * growth, size * growth);
  context.translate(-leaf.x, -leaf.y);
  Object.assign(context, { fillStyle: tone });
  context.fill(leaf.path);
  context.restore();
}

function placeLayer(context: CanvasRenderingContext2D, { mirror, stretch, x, y }: LeafLook): void {
  context.translate(x, y);
  context.scale(mirror, stretch);
}

type ColoredLeaf = { from: number; leaf: BrandLeaf; tone: string };

export type LeafLook = {
  late: number;
  mirror: number;
  size: number;
  stretch: number;
  tones: ReadonlyArray<string>;
  x: number;
  y: number;
};
