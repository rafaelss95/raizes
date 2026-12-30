import type { BrandTree } from '#source/client/scenes/book-film/brand-tree';
import type { CoverLook, Covers } from '#source/client/scenes/book-film/cover-art';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { createdCovers, emblemArea } from '#source/client/scenes/book-film/cover-art';
import { SapGrowth } from '#source/client/scenes/book-film/sap-growth';
import { blankSheet, clearSheet, mix } from '#source/client/scenes/book-film/sheets';

const GLEAM_START = 5.3;
const PRINT_START = 4.5;
const STEP_SECONDS = 1.5;

export class CoverFace {
  readonly sheet;
  readonly #covers: Covers;
  readonly #growth: SapGrowth;
  readonly #scale: number;
  readonly #stamp;

  constructor(look: CoverLook, tree: BrandTree) {
    this.sheet = blankSheet(bookPage, look.scale);
    this.#covers = createdCovers(look, tree);
    this.#growth = new SapGrowth(tree.map);
    this.#scale = look.scale;
    this.#stamp = blankSheet(bookPage, look.scale);
  }

  draw(ending: number): void {
    const { context } = this.sheet;
    const print = clamp((ending - PRINT_START) / STEP_SECONDS);
    const gleam = clamp((ending - GLEAM_START) / STEP_SECONDS);
    clearSheet(this.sheet);
    context.drawImage(this.#covers.bare.canvas, 0, 0);
    if (print > 0) {
      this.#print(print);
      context.drawImage(this.#stamp.canvas, 0, 0);
    }
    if (gleam > 0 && gleam < 1) {
      this.#shine(gleam);
    }
  }

  #print(share: number): void {
    const { canvas, context } = this.#stamp;
    const { height, width, x, y } = emblemArea;
    this.#growth.reach(share);
    clearSheet(this.#stamp);
    context.drawImage(
      this.#growth.mask.canvas,
      x * this.#scale,
      y * this.#scale,
      width * this.#scale,
      height * this.#scale,
    );
    context.globalAlpha = smoothStep((share - 0.25) / 0.75);
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-in';
    context.drawImage(this.#covers.finished.canvas, 0, 0);
  }

  #shine(share: number): void {
    const { canvas, context } = this.sheet;
    const { height, width } = canvas;
    const middle = mix(-0.6, 1.6, share) * width;
    const reach = width * 0.35;
    const light = context.createLinearGradient(middle - reach, 0, middle + reach, height * 0.3);
    light.addColorStop(0, 'rgb(255 240 190/0)');
    light.addColorStop(0.5, 'rgb(255 246 214/.95)');
    light.addColorStop(1, 'rgb(255 240 190/0)');
    context.globalCompositeOperation = 'soft-light';
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
  }
}
