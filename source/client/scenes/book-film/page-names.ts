import type { SplitName } from '#source/client/family/names';
import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { nameTimes } from '#source/client/scenes/book-film/film-names';
import { spread, treeFoot } from '#source/client/scenes/book-film/page-art';
import { spreadColors } from '#source/client/scenes/book-film/sheets';

const FADE_SECONDS = 0.9;
const LONGEST_LINE = 86;
const inkColors = ['#7c4c0e', '#9c6417', '#6d430c'];
const lightColors = ['#f3cf7c', '#fff3c8', '#e6b655'];
const spots = [
  { x: 67, y: treeFoot.y - 23 },
  { x: spread.width - 67, y: treeFoot.y - 23 },
  { x: 67, y: 39 },
  { x: spread.width - 67, y: 39 },
];

export class PageNames {
  readonly #fontFamily: string;
  #names: ReadonlyArray<PlacedName>;
  readonly #scale: number;

  constructor(names: ReadonlyArray<SplitName>, fontFamily: string, scale: number) {
    const skipped = nameTimes.length - names.length;
    this.#fontFamily = fontFamily;
    this.#names = names.map((name, index) => ({ name, share: 0, timeIndex: index + skipped }));
    this.#scale = scale;
  }

  draw(context: CanvasRenderingContext2D, moment: FilmMoment): void {
    const { depth, drain, elapsed, growth, swing } = moment;
    this.#names = this.#names.map((name) => {
      const { from = 1, until = 0 } = nameTimes[name.timeIndex] ?? {};
      const isShown = growth >= from && growth < until && drain === 0;
      const step = (elapsed / FADE_SECONDS) * (isShown ? 1 : -1.3);
      return { ...name, share: clamp(name.share + step) };
    });
    for (const { name, share, timeIndex } of this.#names) {
      const { x, y } = spots[nameTimes[timeIndex]?.spot ?? 0] ?? treeFoot;
      if (share > 0) {
        context.save();
        context.translate(x + swing * depth * 2.5, y + (1 - smoothStep(share)) * 5);
        Object.assign(context, { globalAlpha: smoothStep(share) });
        this.#write(context, name, depth > 0.5);
        context.restore();
      }
    }
  }

  #write(
    context: CanvasRenderingContext2D,
    { givenName, surname }: SplitName,
    isNight: boolean,
  ): void {
    const gold = context.createLinearGradient(-40, -12, 40, 14);
    Object.assign(context, {
      fillStyle: spreadColors(gold, isNight ? lightColors : inkColors),
      textAlign: 'center',
    });
    if (isNight) {
      Object.assign(context, { shadowBlur: 4 * this.#scale, shadowColor: 'rgb(4 12 8/.9)' });
    }
    Object.assign(context, { font: `600 14.5px ${this.#fontFamily}` });
    context.fillText(givenName, 0, 0, LONGEST_LINE);
    Object.assign(context, { font: `italic 500 12.5px ${this.#fontFamily}` });
    context.fillText(surname, 0, 14.5, LONGEST_LINE);
  }
}

type PlacedName = { name: SplitName; share: number; timeIndex: number };
