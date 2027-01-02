import type { BrandEmblem } from '#source/client/scenes/book-film/brand-tree';
import type { CoverLook, Covers } from '#source/client/scenes/book-film/cover-art';
import { clamp } from '#source/client/motion/easing';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { createdCovers } from '#source/client/scenes/book-film/cover-art';
import { blankSheet, clearSheet, mix } from '#source/client/scenes/book-film/sheets';

const GLEAM_SECONDS = 1.1;
const GLEAM_START = 1.4;

export class CoverFace {
  readonly sheet;
  readonly #covers: Covers;

  constructor(look: CoverLook, emblem: BrandEmblem) {
    this.sheet = blankSheet(bookPage, look.scale);
    this.#covers = createdCovers(look, emblem);
  }

  draw(ending: number): void {
    const { bare, finished } = this.#covers;
    const gleam = clamp((ending - GLEAM_START) / GLEAM_SECONDS);
    clearSheet(this.sheet);
    this.sheet.context.drawImage((ending < 0 ? bare : finished).canvas, 0, 0);
    if (gleam > 0 && gleam < 1) {
      this.#shine(gleam);
    }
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
