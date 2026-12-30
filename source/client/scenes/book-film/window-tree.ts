import type { BrandTree } from '#source/client/scenes/book-film/brand-tree';
import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
import type { Sheet } from '#source/client/scenes/book-film/sheets';
import type { TreeArt } from '#source/client/scenes/book-film/tree-art';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { LeafLayer, leafLooks } from '#source/client/scenes/book-film/leaf-layer';
import { OutlineLayer } from '#source/client/scenes/book-film/outline-layer';
import { treeFoot } from '#source/client/scenes/book-film/page-art';
import { SapGrowth } from '#source/client/scenes/book-film/sap-growth';
import { TREE_SIDE } from '#source/client/scenes/book-film/sap-map';
import {
  blankSheet,
  clearSheet,
  mix,
  spreadColors,
  writeMasked,
} from '#source/client/scenes/book-film/sheets';
import { createdTreeArt } from '#source/client/scenes/book-film/tree-art';

const FOOT_SHARE = 0.925;
const TREE_REACH = 205;

export class WindowTree {
  readonly #art: TreeArt;
  #isInkTurn = false;
  readonly #ink: PaintedSap;
  readonly #layers: ReadonlyArray<LeafLayer>;
  readonly #outlines: OutlineLayer;
  readonly #wood: PaintedSap;
  #wholeTree: Sheet | null = null;

  constructor(tree: BrandTree, side: number) {
    this.#art = createdTreeArt(tree, side);
    this.#ink = paintedSap(tree, side);
    this.#layers = leafLooks.map((look) => new LeafLayer(tree.leaves, look, side));
    this.#outlines = new OutlineLayer(tree.leaves, side);
    this.#wood = paintedSap(tree, side);
  }

  draw(context: CanvasRenderingContext2D, moment: FilmMoment): void {
    const { depth, drain, growth, swing } = moment;
    if (growth === 0) {
      return;
    }
    this.#grow(moment);
    if (depth > 0) {
      const width = TREE_REACH * 1.5;
      const slide = swing * depth;
      const strength = 0.25 + 0.75 * smoothStep((growth - 0.45) / 0.45);
      context.save();
      Object.assign(context, { globalAlpha: depth * strength * 0.8 });
      const left = treeFoot.x + 8 + slide * 3 - width / 2;
      const top = treeFoot.y + 15 - TREE_REACH * (FOOT_SHARE + 0.25);
      context.drawImage(this.#art.shadow.canvas, left, top, width, width);
      context.restore();
    }
    if (drain === 0) {
      this.#drawGrowing(context, moment);
    } else {
      this.#drawDraining(context, moment);
    }
  }

  #drawDraining(context: CanvasRenderingContext2D, moment: FilmMoment): void {
    const { drain, hush } = moment;
    const line = mix(-120, 900, smoothStep(drain));
    inTree(context, moment, 0, () => {
      context.beginPath();
      context.rect(-400, -400, 1600, 460 + line);
      context.clip();
      Object.assign(context, { globalAlpha: Math.sin(drain * Math.PI * 0.75) * 0.8 * (1 - hush) });
      context.drawImage(this.#art.glow.canvas, -112, -112, 1024, 1024);
      Object.assign(context, { globalAlpha: 1 - hush });
      drawWhole(context, this.#art.emblem);
      Object.assign(context, { globalAlpha: hush });
      drawWhole(context, this.#art.aged);
    });
    if (drain < 1) {
      this.#wholeTree ??= this.#gathered();
      const { shine } = this.#wood;
      const { height, width } = shine.canvas;
      const edge = (line / TREE_SIDE) * height;
      clearSheet(shine);
      shine.context.drawImage(this.#wholeTree.canvas, 0, 0);
      shine.context.globalCompositeOperation = 'destination-in';
      shine.context.fillStyle = spreadColors(
        shine.context.createLinearGradient(0, edge - height * 0.07, 0, edge + height * 0.07),
        ['rgb(0 0 0/0)', '#000'],
      );
      shine.context.fillRect(0, 0, width, height);
      inTree(context, moment, 0, () => {
        drawWhole(context, shine);
      });
    }
  }

  #drawGrowing(context: CanvasRenderingContext2D, moment: FilmMoment): void {
    const { age, depth, growth, isStill } = moment;
    const sway = isStill ? 0 : Math.sin(age * 0.7) * 0.01 * depth;
    const drawLayer = (layer: LeafLayer | undefined, index: number): void => {
      const flutter = isStill ? 0 : Math.sin(age * 1.1 + index * 2) * 0.003;
      inTree(context, moment, sway * (1.5 - index * 0.4) + flutter, () => {
        if (layer != null) {
          drawWhole(context, layer.sheet);
          layer.drawYoung(context);
        }
      });
    };
    const [back, middle, front] = this.#layers;
    drawLayer(back, 0);
    drawLayer(middle, 1);
    inTree(context, moment, sway, () => {
      drawWhole(context, this.#ink.shown);
      drawWhole(context, this.#outlines.sheet);
      this.#outlines.drawYoung(context);
      drawWhole(context, this.#wood.shown);
      Object.assign(context, { globalCompositeOperation: 'lighter' });
      if (growth < 0.54) {
        drawWhole(context, this.#ink.shine);
      }
      if (growth > 0.4 && growth < 0.88) {
        Object.assign(context, { globalAlpha: 0.45 });
        drawWhole(context, this.#wood.shine);
      }
    });
    drawLayer(front, 2);
  }

  #gathered(): Sheet {
    const { height, width } = this.#ink.shown.canvas;
    const whole = blankSheet({ height, width });
    const [back, middle, front] = this.#layers;
    for (const sheet of [back?.sheet, middle?.sheet, this.#wood.shown, front?.sheet]) {
      if (sheet == null) {
        continue;
      }
      whole.context.drawImage(sheet.canvas, 0, 0);
    }
    return whole;
  }

  #grow({ drain, elapsed, growth, isStill }: FilmMoment): void {
    if (drain > 0) {
      return;
    }
    this.#isInkTurn = !this.#isInkTurn;
    if (isStill || this.#isInkTurn) {
      paintSap(this.#ink, this.#art.sketch, this.#art.spark, clamp(growth / 0.52));
    }
    if (isStill || !this.#isInkTurn) {
      paintSap(this.#wood, this.#art.wood, this.#art.spark, clamp((growth - 0.4) / 0.46));
    }
    this.#outlines.advance(growth, elapsed);
    for (const layer of this.#layers) {
      layer.advance(growth, elapsed);
    }
  }
}

function drawWhole(context: CanvasRenderingContext2D, { canvas }: Sheet): void {
  context.drawImage(canvas, 0, 0, TREE_SIDE, TREE_SIDE);
}

function inTree(
  context: CanvasRenderingContext2D,
  { depth, swing }: FilmMoment,
  lean: number,
  draw: () => void,
): void {
  context.save();
  context.translate(treeFoot.x - 1 - swing * depth * 7, treeFoot.y + 6);
  context.transform(1, 0, -lean, 1, 0, 0);
  context.translate(-TREE_REACH / 2, -TREE_REACH * FOOT_SHARE);
  context.scale(TREE_REACH / TREE_SIDE, TREE_REACH / TREE_SIDE);
  draw();
  context.restore();
}

function paintSap(sap: PaintedSap, picture: Sheet, spark: Sheet, share: number): void {
  if (sap.growth.reach(share)) {
    writeMasked(sap.shown, picture.canvas, sap.growth.mask.canvas);
    writeMasked(sap.shine, spark.canvas, sap.growth.shine.canvas);
  }
}

function paintedSap({ map }: BrandTree, side: number): PaintedSap {
  const size = { height: side, width: side };
  return { growth: new SapGrowth(map), shine: blankSheet(size), shown: blankSheet(size) };
}

type PaintedSap = { growth: SapGrowth; shine: Sheet; shown: Sheet };
