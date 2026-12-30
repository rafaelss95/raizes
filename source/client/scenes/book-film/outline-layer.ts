import type { BrandLeaf } from '#source/client/scenes/book-film/brand-tree';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { clamp } from '#source/client/motion/easing';
import { GOLDEN_TURN } from '#source/client/scenes/book-film/leaf-layer';
import { Sprouts } from '#source/client/scenes/book-film/sprouts';
import { treeSheet } from '#source/client/scenes/book-film/tree-art';

const OUTLINE_SECONDS = 0.9;

export class OutlineLayer {
  readonly sheet: Sheet;
  readonly #sprouts: Sprouts<InkedLeaf>;

  constructor(leaves: ReadonlyArray<BrandLeaf>, side: number) {
    this.sheet = treeSheet(side);
    const items = leaves.map((leaf) => {
      const luck = (leaf.index * GOLDEN_TURN) % 1;
      return { from: 0.07 + 0.52 * clamp(leaf.order * 0.95 + luck * 0.06), leaf };
    });
    this.#sprouts = new Sprouts(items, OUTLINE_SECONDS, ({ leaf }) => {
      drawOutline(this.sheet.context, leaf, 1);
    });
  }

  advance(growth: number, elapsed: number): void {
    this.#sprouts.advance(growth, elapsed);
  }

  drawYoung(context: CanvasRenderingContext2D): void {
    for (const { age, item } of this.#sprouts.young) {
      drawOutline(context, item.leaf, age);
    }
  }
}

function drawOutline(context: CanvasRenderingContext2D, leaf: BrandLeaf, share: number): void {
  const length = leaf.size * 2.6;
  context.save();
  context.translate(leaf.x, leaf.y);
  context.scale(1.3, 1.3);
  context.translate(-leaf.x, -leaf.y);
  Object.assign(context, { fillStyle: `rgb(60 34 8/${String(0.45 * share)})` });
  context.fill(leaf.path);
  context.setLineDash([length * share, length * 3]);
  Object.assign(context, { lineWidth: 3.4, strokeStyle: '#efc766' });
  context.stroke(leaf.path);
  context.restore();
}

type InkedLeaf = { from: number; leaf: BrandLeaf };
