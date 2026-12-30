import type { BrandTree } from '#source/client/scenes/book-film/brand-tree';
import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
import type { PageArt } from '#source/client/scenes/book-film/page-art';
import type { PageNames } from '#source/client/scenes/book-film/page-names';
import type { Area, Sheet } from '#source/client/scenes/book-film/sheets';
import { smoothStep } from '#source/client/motion/easing';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { FallingLeaves } from '#source/client/scenes/book-film/falling-leaves';
import {
  createdPageArt,
  grownArea,
  spread,
  spreadArea,
  treeFoot,
  windowArea,
} from '#source/client/scenes/book-film/page-art';
import { blankSheet, clearSheet, traceBox } from '#source/client/scenes/book-film/sheets';
import { WindowTree } from '#source/client/scenes/book-film/window-tree';
import { fillCircle } from '#source/client/scenes/camera/canvas-frame';

const LINING_LINES = 4;
const TREE_PIXELS = 218;
const motes = Array.from({ length: 34 }, (_item, index) => ({
  nearness: 0.3 + seededNoise('mote-near', index),
  radius: 0.5 + seededNoise('mote-size', index) * 0.9,
  speed: 0.03 + seededNoise('mote-speed', index) * 0.05,
  start: seededNoise('mote-start', index),
  x: seededNoise('mote-x', index),
}));

export class PageWindow {
  readonly left: Sheet;
  readonly right: Sheet;
  readonly #art: PageArt;
  readonly #falling = new FallingLeaves();
  readonly #names: PageNames;
  readonly #scale: number;
  readonly #sheet: Sheet;
  readonly #tree: WindowTree;

  constructor(tree: BrandTree, names: PageNames, scale: number) {
    this.left = blankSheet(bookPage, scale);
    this.right = blankSheet(bookPage, scale);
    this.#art = createdPageArt(scale);
    this.#names = names;
    this.#scale = scale;
    this.#sheet = blankSheet(spread, scale);
    this.#tree = new WindowTree(tree, Math.round(TREE_PIXELS * scale));
  }

  draw(moment: FilmMoment): void {
    const { context } = this.#sheet;
    const { depth } = moment;
    const inner = sunkArea(depth);
    clearSheet(this.#sheet);
    context.setTransform(this.#scale, 0, 0, this.#scale, 0, 0);
    drawOver(context, this.#art.paper, spreadArea);
    context.save();
    if (depth > 0) {
      this.#drawLining(depth);
      traceBox(this.#sheet, inner, 3);
      context.clip();
      this.#drawNight(moment);
    }
    this.#tree.draw(context, moment);
    this.#falling.draw(context, moment);
    this.#names.draw(context, moment);
    context.globalAlpha = depth;
    drawOver(context, this.#art.hollow, inner);
    context.restore();
    drawOver(context, this.#art.frame, spreadArea);
    this.left.context.drawImage(this.#sheet.canvas, 0, 0, spread.width, spread.height);
    this.right.context.drawImage(
      this.#sheet.canvas,
      -bookPage.width,
      0,
      spread.width,
      spread.height,
    );
  }

  #drawLining(depth: number): void {
    const { context } = this.#sheet;
    const { height, width, x, y } = windowArea;
    traceBox(this.#sheet, windowArea, 5);
    context.clip();
    context.globalAlpha = Math.min(1, depth * 2.5);
    context.fillStyle = '#8a6636';
    context.fillRect(x, y, width, height);
    const top = context.createLinearGradient(0, y, 0, y + 8);
    top.addColorStop(0, '#50351a');
    top.addColorStop(1, '#8f6b3c');
    context.fillStyle = top;
    context.fillRect(x, y, width, 8 * depth + 1);
    context.fillStyle = '#dcc08a';
    context.fillRect(x, y + height - 5 * depth - 1, width, 6);
    context.strokeStyle = 'rgb(60 34 10/.35)';
    context.lineWidth = 0.4;
    for (let line = 1; line < LINING_LINES; line += 1) {
      traceBox(this.#sheet, grownArea(windowArea, -line * 1.7 * depth), 5);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  #drawNight({ age, depth, swing }: FilmMoment): void {
    const { context } = this.#sheet;
    const slide = swing * depth;
    drawOver(context, this.#art.paper, spreadArea);
    context.globalAlpha = smoothStep(depth * 1.15);
    context.drawImage(
      this.#art.night.canvas,
      slide * 16 - 9,
      -6,
      spread.width + 18,
      spread.height + 12,
    );
    context.globalAlpha = 1;
    for (const { nearness, radius, speed, start, x } of motes) {
      const rise = (start + age * speed) % 1;
      const drift = Math.sin(age * 0.6 + start * 9) * 5 + slide * 22 * nearness;
      fillCircle(
        { context },
        { radius, x: windowArea.x + x * windowArea.width + drift, y: treeFoot.y - rise * 190 },
        `rgb(255 214 120/${(Math.sin(rise * Math.PI) * 0.75 * depth).toFixed(3)})`,
      );
    }
  }
}

function drawOver(context: CanvasRenderingContext2D, { canvas }: Sheet, area: Area): void {
  context.drawImage(canvas, area.x, area.y, area.width, area.height);
}

function sunkArea(depth: number): Area {
  const { height, width, x, y } = windowArea;
  return {
    height: height - 13 * depth,
    width: width - 12 * depth,
    x: x + 6 * depth,
    y: y + 8 * depth,
  };
}
