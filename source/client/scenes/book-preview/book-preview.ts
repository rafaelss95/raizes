import type { Point } from '#source/client/motion/curves';
import type { Area } from '#source/client/scenes/book-film/sheets';
import type { PagePlace } from '#source/client/scenes/book-preview/page-places';
import type { TileMove } from '#source/client/scenes/book-preview/page-tile';
import type { EnlargedTile } from '#source/client/scenes/book-preview/page-viewer';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { closedBookArea } from '#source/client/scenes/book-film/book-film';
import { coverSheet } from '#source/client/scenes/book-film/cover-sheet';
import { partCounts } from '#source/client/scenes/book-preview/book-count';
import { pagePlaces, tilePage } from '#source/client/scenes/book-preview/page-places';
import { PageTile } from '#source/client/scenes/book-preview/page-tile';
import { PartLabel } from '#source/client/scenes/book-preview/part-label';
import { samplePageNumber, samples } from '#source/client/scenes/book-preview/samples';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { drawingScale } from '#source/client/scenes/camera/canvas-frame';

const durations = { close: 640, gather: 700, grow: 560, travel: 820 };
const BARE_COVER = -1;
const closed = { growth: 1.08, tilt: -0.1 };
const PILE_STEP_IN_PIXELS = 0.8;
const SHARPNESS = 2;
const slot = { scale: 0.125, spread: 17, turn: 5 };

export class BookPreview {
  #chosen: ReadonlySet<BookPart> | null = null;
  readonly #desk = elementOf('book-desk', HTMLElement);
  #isGathered = false;
  readonly #labels = bookOrder.map((part) => new PartLabel(part));
  readonly #layer = elementOf('page-tiles', HTMLElement);
  readonly #observer: ResizeObserver;
  readonly #rootId: string;
  readonly #tiles: ReadonlyArray<PageTile>;

  constructor(rootId: string, { onEnlarge, onRetry }: PreviewListeners) {
    this.#rootId = rootId;
    this.#tiles = samples.map((sample) => {
      const tile = new PageTile(sample);
      tile.element.addEventListener('click', () => {
        if (tile.isFailed) {
          openAgain(tile, onRetry).catch(ignoreFailure);
        } else {
          onEnlarge({ tile, tiles: this.#shownTiles() });
        }
      });
      return tile;
    });
    const [cover] = this.#tiles;
    cover?.paint(coverSheet(rootId, drawingScale(SHARPNESS)).canvas);
    this.#layer.replaceChildren(
      ...this.#labels.map(({ element }) => element),
      ...this.#tiles.map(({ element }) => element),
    );
    this.#observer = new ResizeObserver(() => {
      if (!this.#isGathered && this.#chosen != null) {
        this.#settle(new Set());
      }
    });
    this.#observer.observe(this.#desk);
  }

  async draw(book: SampledBook): Promise<void> {
    await Promise.all(
      this.#tiles.map(async (tile) => {
        const { part } = tile.sample;
        const page = book.pages[samplePageNumber(tile.sample, book) - 1];
        if (page != null && book.starts.has(part)) {
          await tile.draw(page);
        }
      }),
    );
  }

  fail(): void {
    for (const tile of this.#tiles) {
      tile.fail();
    }
  }

  async gather(film: HTMLCanvasElement): Promise<void> {
    this.#isGathered = true;
    const book = closedBookArea(this.#areaOf(film));
    const middle = { x: book.x + book.width / 2, y: book.y + book.height / 2 };
    const scale = (book.height / tilePage.height) * closed.growth;
    const shown = this.#shownTiles();
    for (const label of this.#labels) {
      label.place(null);
    }
    for (const tile of this.#tiles) {
      tile.element.dataset.left = String(!shown.includes(tile));
      Object.assign(tile.element, { disabled: true });
    }
    await Promise.all(
      shown.map((tile, index) =>
        tile.move(pilePlace(middle, { index, scale: scale * 0.6, tilt: 0 }), {
          delay: (shown.length - index) * 30,
          duration: durations.gather,
        }),
      ),
    );
    const [first] = this.#tiles;
    first?.cover(
      coverSheet(this.#rootId, drawingScale(SHARPNESS), BARE_COVER).canvas,
      durations.grow,
    );
    await Promise.all(
      shown.map((tile, index) =>
        tile.move(pilePlace(middle, { index, scale, tilt: closed.tilt }), {
          duration: durations.grow,
        }),
      ),
    );
  }

  restore(): void {
    this.#isGathered = false;
    for (const tile of this.#tiles) {
      tile.element.dataset.left = 'false';
      tile.uncover();
    }
    this.#settle(new Set());
  }

  show(parts: ReadonlySet<BookPart>): void {
    const before = this.#chosen;
    this.#chosen = parts;
    const changed = samples.flatMap(({ part }) =>
      before != null && before.has(part) !== parts.has(part) ? [part] : [],
    );
    this.#settle(new Set(changed));
  }

  stop(): void {
    this.#observer.unobserve(this.#desk);
  }

  async tell(book: SampledBook): Promise<void> {
    const counts = partCounts(book);
    for (const label of this.#labels) {
      const count = counts.get(label.part);
      const mates = this.#tiles.filter(({ sample }) => sample.part === label.part);
      const last = mates.at(-1);
      if (count != null && last != null) {
        label.tell(count);
        last.element.dataset.pile = String(count > mates.length);
      }
    }
    await this.draw(book);
  }

  wait(): void {
    for (const tile of this.#tiles) {
      tile.wait();
    }
  }

  #areaOf(element: Element): Area {
    const { height, left, top, width } = element.getBoundingClientRect();
    const layer = this.#layer.getBoundingClientRect();
    return { height, width, x: left - layer.left, y: top - layer.top };
  }

  #isShown(part: BookPart): boolean {
    return this.#chosen?.has(part) === true;
  }

  #raise(tile: PageTile, isTraveling: boolean): void {
    if (tile.isMoving && !isTraveling) {
      return;
    }
    const layer = this.#tiles.length - this.#tiles.indexOf(tile);
    const { style } = tile.element;
    style.zIndex = String(isTraveling ? layer + this.#tiles.length : layer);
  }

  #settle(changed: ReadonlySet<BookPart>): void {
    const shownLabels = this.#labels.filter(({ part }) => this.#isShown(part));
    const groups = shownLabels.map(({ part, width }) => ({
      count: this.#tiles.filter(({ sample }) => sample.part === part).length,
      labelWidth: width,
    }));
    const { labels, pages } = pagePlaces(groups, this.#areaOf(this.#desk));
    const slots = new Map(
      bookOrder.map((part) => [part, this.#areaOf(elementOf(`book-slot-${part}`, HTMLElement))]),
    );
    const shown = this.#shownTiles();
    const isLeaving = [...changed].some((part) => !this.#isShown(part));
    const isStill = changed.size === 0 && !this.#tiles.some(({ isMoving }) => isMoving);
    for (const label of this.#labels) {
      label.place(labels[shownLabels.indexOf(label)] ?? null);
    }
    for (const tile of this.#tiles) {
      const { part } = tile.sample;
      const mates = this.#tiles.filter((other) => other.sample.part === part);
      const index = mates.indexOf(tile);
      const isTraveling = changed.has(part);
      const timing = moveTiming({ index, isLeaving, isTraveling });
      this.#raise(tile, isTraveling);
      const place = pages[shown.indexOf(tile)];
      Object.assign(tile.element, { disabled: place == null });
      const goal = place ?? slotPlace(slots.get(part), index - (mates.length - 1) / 2);
      tile.move(goal, isStill ? {} : timing).catch(ignoreFailure);
    }
  }

  #shownTiles(): ReadonlyArray<PageTile> {
    return this.#tiles.filter(({ sample }) => this.#isShown(sample.part));
  }
}

function moveTiming({ index, isLeaving, isTraveling }: TurnToMove): TileMove {
  if (!isTraveling) {
    return { delay: isLeaving ? 240 : 0, duration: durations.close };
  }
  const delay = index * 90 + (isLeaving ? 0 : 140);
  return { delay, duration: durations.travel, isLifted: true };
}

async function openAgain(tile: PageTile, onRetry: () => void): Promise<void> {
  const hasPage = await tile.drawAgain();
  if (!hasPage) {
    onRetry();
  }
}

function pilePlace({ x, y }: Point, { index, scale, tilt }: Pile): PagePlace {
  const half = { height: tilePage.height / 2, width: tilePage.width / 2 };
  const across = half.width * Math.cos(tilt) - half.height * Math.sin(tilt);
  const down = half.width * Math.sin(tilt) + half.height * Math.cos(tilt);
  const step = index * PILE_STEP_IN_PIXELS;
  return {
    scale,
    turn: (tilt * 180) / Math.PI,
    x: x - across * scale + step,
    y: y - down * scale + step,
  };
}

function slotPlace(area: Area | undefined, side: number): PagePlace {
  const { height, width, x, y } = area ?? { height: 0, width: 0, x: 0, y: 0 };
  return {
    scale: slot.scale,
    turn: Math.sign(side) * slot.turn,
    x: x + (width - tilePage.width * slot.scale) / 2 + side * slot.spread,
    y: y + (height - tilePage.height * slot.scale) / 2,
  };
}

type Enlarge = (enlarged: EnlargedTile) => void;

type Pile = { index: number; scale: number; tilt: number };

type PreviewListeners = { onEnlarge: Enlarge; onRetry: () => void };

type TurnToMove = { index: number; isLeaving: boolean; isTraveling: boolean };
