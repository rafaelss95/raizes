import type { PagePlace } from '#source/client/scenes/book-preview/page-places';
import type { Sample } from '#source/client/scenes/book-preview/samples';
import { isMotionReduced } from '#source/client/page/dom';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { pagesHeight } from '#source/client/scenes/book-preview/page-places';
import { enlargeText } from '#source/client/texts/book-texts';

const LABEL_GAP_IN_PIXELS = 3;
const LIFT = 'translateY(-14px) scale(1.14) rotate(-3deg)';
const MOVE_EASING = 'cubic-bezier(.3,1,.4,1)';

export class PageTile {
  readonly art: HTMLCanvasElement;
  readonly element = document.createElement('button');
  readonly label = document.createElement('span');
  readonly sample: Sample;
  #cover: HTMLCanvasElement | null = null;
  #place = '';
  #running: Animation | null = null;

  constructor(sample: Sample, art: HTMLCanvasElement, pileCount: number) {
    this.art = art;
    this.sample = sample;
    const { element, label } = this;
    Object.assign(element, { className: 'page-tile', type: 'button' });
    Object.assign(element.style, {
      height: `${String(bookPage.height)}px`,
      width: `${String(bookPage.width)}px`,
    });
    element.dataset.pile = String(pileCount);
    element.setAttribute('aria-label', enlargeText(sample.title));
    element.append(art);
    Object.assign(label, { className: 'page-tile-label', textContent: sample.label });
    label.setAttribute('aria-hidden', 'true');
  }

  cover(sheet: HTMLCanvasElement, duration: number): void {
    sheet.classList.add('page-tile-cover');
    this.#cover = sheet;
    this.element.append(sheet);
    if (!isMotionReduced()) {
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration });
    }
  }

  async move(goal: PagePlace, move: TileMove = {}): Promise<void> {
    const place = placeTransform(goal);
    if (place === this.#place) {
      return;
    }
    const isStill = this.#place.length === 0 || move.duration == null || isMotionReduced();
    this.#place = place;
    this.#hold();
    const { style } = this.element;
    const { transform } = style;
    style.transform = place;
    if (!isStill) {
      await this.#travel([{ transform }, { transform: place }], move);
    }
  }

  placeLabel({ scale, x, y }: PagePlace, isShown: boolean): void {
    const { style } = this.label;
    if (isShown) {
      const top = y + pagesHeight(scale) + LABEL_GAP_IN_PIXELS;
      style.transform = `translate(${String(x)}px, ${String(top)}px)`;
    }
    this.label.dataset.shown = String(isShown);
  }

  uncover(): void {
    this.#cover?.remove();
    this.#cover = null;
  }

  #hold(): void {
    const running = this.#running;
    this.#running = null;
    if (running?.playState === 'running') {
      running.commitStyles();
    }
    running?.cancel();
  }

  async #travel(
    frames: Keyframe[],
    { delay = 0, duration = 0, isLifted = false }: TileMove,
  ): Promise<void> {
    const timing = { delay, duration, fill: 'backwards' } as const;
    if (isLifted) {
      this.art.animate([{}, { offset: 0.3, transform: LIFT }, {}], { ...timing, easing: 'ease' });
    }
    const running = this.element.animate(frames, { ...timing, easing: MOVE_EASING });
    this.#running = running;
    try {
      await running.finished;
    } catch {
      return;
    }
    if (this.#running === running) {
      this.#running = null;
    }
  }
}

function placeTransform({ scale, turn = 0, x, y }: PagePlace): string {
  return `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)}) rotate(${String(turn)}deg)`;
}

export type TileMove = { delay?: number; duration?: number; isLifted?: boolean };
