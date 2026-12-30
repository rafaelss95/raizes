import type { Sheet } from '#source/client/scenes/book-film/sheets';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { addGrain, blankSheet } from '#source/client/scenes/book-film/sheets';

const LINE_STEP = 9;
const storyLine = { gap: 5, size: 8, step: 11 };
export const pageColors = {
  accent: '#2d5a3d',
  gold: '#b98b3a',
  ink: '#33240f',
  line: 'rgb(51 36 15/.34)',
  oldPaper: '#cda867',
  paper: '#f1e3c2',
};
export const MARGIN_IN_PIXELS = 18;

export class SamplePaper {
  readonly sheet: Sheet;
  readonly #fontFamily: string;

  constructor(fontFamily: string, scale: number) {
    this.sheet = blankSheet(bookPage, scale);
    this.#fontFamily = fontFamily;
    const { context } = this.sheet;
    context.fillStyle = pageColors.paper;
    context.fillRect(0, 0, bookPage.width, bookPage.height);
    addGrain(this.sheet, 0.05);
  }

  lines({
    count,
    seed,
    width = bookPage.width - MARGIN_IN_PIXELS * 2,
    x = MARGIN_IN_PIXELS,
    y,
  }: Lines): void {
    const { context } = this.sheet;
    context.fillStyle = pageColors.line;
    for (let index = 0; index < count; index += 1) {
      const share = index === count - 1 ? 0.55 : 0.9 + seededNoise(seed, index) * 0.1;
      context.fillRect(x, y + index * LINE_STEP, width * share, 3);
    }
  }

  paragraphs(texts: ReadonlyArray<string>, top: number): void {
    let y = top;
    for (const text of texts) {
      for (const line of this.#wrapped(text)) {
        if (y > bookPage.height - MARGIN_IN_PIXELS) {
          return;
        }
        this.write(line, { size: storyLine.size, x: MARGIN_IN_PIXELS, y });
        y += storyLine.step;
      }
      y += storyLine.gap;
    }
  }

  title(text: string): void {
    const { context } = this.sheet;
    const middle = bookPage.width / 2;
    this.write(text, { align: 'center', size: 18, weight: 600, x: middle, y: 34 });
    context.fillStyle = pageColors.gold;
    context.fillRect(middle - 22, 43, 44, 1.6);
  }

  write(
    text: string,
    {
      align = 'start',
      color,
      size,
      weight = 400,
      width = bookPage.width - MARGIN_IN_PIXELS * 2,
      x,
      y,
    }: Writing,
  ): void {
    const { context } = this.sheet;
    Object.assign(context, {
      fillStyle: color ?? pageColors.ink,
      font: `${String(weight)} ${String(size)}px ${this.#fontFamily}`,
      textAlign: align,
    });
    context.fillText(text, x, y, width);
  }

  #wrapped(text: string): ReadonlyArray<string> {
    const { context } = this.sheet;
    context.font = `400 ${String(storyLine.size)}px ${this.#fontFamily}`;
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line.length === 0 ? word : `${line} ${word}`;
      const isTooWide = context.measureText(longer).width > bookPage.width - MARGIN_IN_PIXELS * 2;
      if (isTooWide && line.length > 0) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    return [...lines, line];
  }
}

type Lines = { count: number; seed: string; width?: number; x?: number; y: number };

type Writing = {
  align?: CanvasTextAlign;
  color?: string;
  size: number;
  weight?: number;
  width?: number;
  x: number;
  y: number;
};
