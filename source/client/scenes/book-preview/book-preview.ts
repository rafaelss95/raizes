import type { Point } from '#source/client/motion/curves';
import type { Area } from '#source/client/scenes/book-film/sheets';
import type { PagePlace } from '#source/client/scenes/book-preview/page-places';
import type { EnlargedTile } from '#source/client/scenes/book-preview/page-viewer';
import type { SampleLook } from '#source/client/scenes/book-preview/sample-art';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { closedBookArea } from '#source/client/scenes/book-film/book-film';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { pagePlaces } from '#source/client/scenes/book-preview/page-places';
import { PageTile } from '#source/client/scenes/book-preview/page-tile';
import { coverArt, sampleArt } from '#source/client/scenes/book-preview/sample-art';
import { SampleName, samples } from '#source/client/scenes/book-preview/samples';
import { drawingScale } from '#source/client/scenes/camera/canvas-frame';

const durations = { close: 640, gather: 700, grow: 560, travel: 820 };
const BARE_COVER = -1;
const closed = { growth: 1.08, tilt: -0.1 };
const PILE_STEP_IN_PIXELS = 0.8;
const SHARPNESS = 2;
const pileCounts = new Map([
  [SampleName.FAN, 1],
  [SampleName.INDEX, 1],
  [SampleName.PARENT, 2],
  [SampleName.SECOND_STORY, 1],
  [SampleName.TRANSCRIPTION, 4],
]);
const slot = { scale: 0.125, spread: 17, turn: 5 };

export class BookPreview {
  #chosen: ReadonlySet<BookPart> | null = null;
  readonly #desk = elementOf('book-desk', HTMLElement);
  #isGathered = false;
  readonly #layer = elementOf('page-tiles', HTMLElement);
  readonly #look: SampleLook;
  readonly #observer: ResizeObserver;
  readonly #tiles: ReadonlyArray<PageTile>;

  constructor(rootId: string, onEnlarge: Enlarge) {
    const { fontFamily } = getComputedStyle(this.#desk);
    const look = { fontFamily, rootId, scale: drawingScale(SHARPNESS) };
    this.#look = look;
    this.#tiles = samples.map((sample) => {
      const art = sampleArt(sample.name, look).canvas;
      const tile = new PageTile(sample, art, pileCounts.get(sample.name) ?? 0);
      tile.element.addEventListener('click', () => {
        onEnlarge({ look, tile, tiles: this.#shownTiles() });
      });
      return tile;
    });
    this.#layer.replaceChildren(...this.#tiles.flatMap(({ element, label }) => [element, label]));
    this.#observer = new ResizeObserver(() => {
      if (!this.#isGathered && this.#chosen != null) {
        this.#settle(new Set());
      }
    });
    this.#observer.observe(this.#desk);
  }

  async gather(film: HTMLCanvasElement): Promise<void> {
    this.#isGathered = true;
    const book = closedBookArea(this.#areaOf(film));
    const middle = { x: book.x + book.width / 2, y: book.y + book.height / 2 };
    const scale = (book.height / bookPage.height) * closed.growth;
    const shown = this.#shownTiles();
    for (const tile of this.#tiles) {
      tile.label.dataset.shown = 'false';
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
    first?.cover(coverArt(this.#look, BARE_COVER).canvas, durations.grow);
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

  #areaOf(element: Element): Area {
    const { height, left, top, width } = element.getBoundingClientRect();
    const layer = this.#layer.getBoundingClientRect();
    return { height, width, x: left - layer.left, y: top - layer.top };
  }

  #settle(changed: ReadonlySet<BookPart>): void {
    const area = this.#areaOf(this.#desk);
    const shown = this.#shownTiles();
    const places = pagePlaces(shown.length, area);
    const isLeaving = [...changed].some((part) => this.#chosen?.has(part) !== true);
    for (const tile of this.#tiles) {
      const { part } = tile.sample;
      const mates = this.#tiles.filter((other) => other.sample.part === part);
      const index = mates.indexOf(tile);
      const place = places[shown.indexOf(tile)];
      const isTraveling = changed.has(part);
      const timing = isTraveling
        ? { delay: index * 90 + (isLeaving ? 0 : 140), duration: durations.travel }
        : { delay: isLeaving ? 240 : 0, duration: durations.close };
      const { element } = tile;
      const layer = this.#tiles.length - this.#tiles.indexOf(tile);
      element.style.zIndex = String(isTraveling ? layer + this.#tiles.length : layer);
      Object.assign(element, { disabled: place == null });
      const goal = place ?? this.#slotPlace(part, index - (mates.length - 1) / 2);
      tile.placeLabel(goal, place != null);
      tile
        .move(goal, changed.size === 0 ? {} : { ...timing, isLifted: isTraveling })
        .catch(ignoreFailure);
    }
  }

  #shownTiles(): ReadonlyArray<PageTile> {
    return this.#tiles.filter(({ sample }) => this.#chosen?.has(sample.part) === true);
  }

  #slotPlace(part: BookPart, side: number): PagePlace {
    const { height, width, x, y } = this.#areaOf(elementOf(`book-slot-${part}`, HTMLElement));
    return {
      scale: slot.scale,
      turn: Math.sign(side) * slot.turn,
      x: x + (width - bookPage.width * slot.scale) / 2 + side * slot.spread,
      y: y + (height - bookPage.height * slot.scale) / 2,
    };
  }
}

function pilePlace({ x, y }: Point, { index, scale, tilt }: Pile): PagePlace {
  const half = { height: bookPage.height / 2, width: bookPage.width / 2 };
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

type Enlarge = (enlarged: EnlargedTile) => void;

type Pile = { index: number; scale: number; tilt: number };
