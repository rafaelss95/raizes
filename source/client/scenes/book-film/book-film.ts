import type { BookPose } from '#source/client/scenes/book-film/book-volume';
import type { FilmName } from '#source/client/scenes/book-film/film-names';
import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
import type { Area } from '#source/client/scenes/book-film/sheets';
import type { ScreenSize } from '#source/client/scenes/camera/camera';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { drawBook, bookPage } from '#source/client/scenes/book-film/book-volume';
import { brandTree } from '#source/client/scenes/book-film/brand-tree';
import { CoverFace } from '#source/client/scenes/book-film/cover-face';
import { PageNames } from '#source/client/scenes/book-film/page-names';
import { PageWindow } from '#source/client/scenes/book-film/page-window';
import { mix } from '#source/client/scenes/book-film/sheets';
import { canvasSize, drawingScale, sizedFrame } from '#source/client/scenes/camera/canvas-frame';

const FILM_END = 2.6;
const LARGEST_ZOOM = 2.2;
const LONGEST_FRAME = 0.1;
const REST_SHARE = 1.8;
const WHOLE_GROWTH = 0.994;
const growthSpeeds = { finished: 0.4, writing: 0.13 };
const seconds = { closing: 1.9, frame: 0.03, hold: 0.5, opening: 2.3, rest: 0.7, still: 10 };

export class BookFilm {
  #age = 0;
  #canvas: HTMLCanvasElement;
  readonly #cover: CoverFace;
  #end: (() => void) | null = null;
  #ending = -seconds.hold;
  #growth = 0;
  readonly #isStill: boolean;
  #isSettled = false;
  #lastFrame: number | null = null;
  readonly #pages: PageWindow;
  #pause: number | null = null;
  #request = 0;
  readonly #scale = drawingScale(3);
  #share = 0;
  readonly #size: ScreenSize;

  constructor(canvas: HTMLCanvasElement, { isFinished, names, titleLines }: FilmLook) {
    this.#isStill = isFinished || isMotionReduced();
    const { fontFamily } = getComputedStyle(canvas);
    this.#size = canvasSize(canvas);
    const { open } = zoomsFor(this.#size);
    const scale = Math.min(this.#scale * Math.max(1, open) * 1.15, 3);
    const pageScale = Math.min(scale, 2.4);
    const tree = brandTree();
    this.#canvas = canvas;
    this.#cover = new CoverFace({ fontFamily, scale, titleLines }, tree);
    this.#pages = new PageWindow(tree, new PageNames(names, fontFamily, pageScale), pageScale);
    if (this.#isStill) {
      this.#drawStill();
    } else {
      this.#wait();
    }
  }

  close(): Promise<void> {
    return new Promise((resolve) => {
      this.#end = resolve;
      this.tell(1);
    });
  }

  showOn(canvas: HTMLCanvasElement): void {
    if (this.#canvas !== canvas) {
      this.#canvas = canvas;
      this.#draw(0);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.#request);
  }

  tell(share: number): void {
    this.#share = share;
    if (this.#isStill) {
      this.#drawStill();
    }
  }

  #draw(elapsed: number): void {
    const opening = clamp((this.#age - seconds.rest) / seconds.opening);
    const closing = clamp(this.#ending / seconds.closing);
    const openness = smoothStep(Math.min(opening, 1 - closing));
    const swing = this.#isStill ? 0 : Math.sin(this.#age * 0.55);
    if (!this.#isSettled) {
      this.#pages.draw(this.#moment(elapsed, swing));
      this.#isSettled = this.#ending >= 0;
    }
    this.#cover.draw(this.#ending);
    const { context } = sizedFrame(this.#canvas, this.#size, this.#scale);
    context.clearRect(0, 0, this.#size.width, this.#size.height);
    drawBook(
      { context, pose: poseAt(this.#size, openness, swing), size: this.#size },
      { cover: this.#cover.sheet, left: this.#pages.left, right: this.#pages.right },
    );
  }

  #drawStill(): void {
    const isWhole = this.#share === 1;
    this.#age = seconds.still;
    this.#ending = isWhole ? FILM_END : -seconds.hold;
    this.#growth = this.#share;
    this.#draw(seconds.still);
    if (isWhole) {
      this.#end?.();
    }
  }

  #grow(elapsed: number): void {
    if (this.#growth === 1) {
      this.#ending += elapsed;
      return;
    }
    if (this.#age < seconds.rest + seconds.opening * 0.8) {
      return;
    }
    const isFinished = this.#share === 1;
    const speed = isFinished ? growthSpeeds.finished : growthSpeeds.writing;
    const missing = Math.max(0, this.#share - this.#growth);
    this.#growth += elapsed * Math.min(speed, missing * 2.4);
    if (isFinished && this.#growth > WHOLE_GROWTH) {
      this.#growth = 1;
    }
  }

  #moment(elapsed: number, swing: number): FilmMoment {
    return {
      age: this.#age,
      depth: smoothStep((this.#growth - 0.3) / 0.26),
      elapsed,
      growth: this.#growth,
      isStill: this.#isStill,
      swing,
    };
  }

  #play(now: number): void {
    const passed = (now - (this.#lastFrame ?? now)) / 1000;
    this.#pause ??= Math.max(seconds.frame, passed * REST_SHARE);
    if (passed > 0 && passed < this.#pause) {
      this.#wait();
      return;
    }
    const elapsed = Math.min(LONGEST_FRAME, passed);
    this.#lastFrame = now;
    this.#pause = null;
    this.#age += elapsed;
    this.#grow(elapsed);
    this.#draw(elapsed);
    if (this.#ending < FILM_END) {
      this.#wait();
    } else {
      this.#end?.();
    }
  }

  #wait(): void {
    this.#request = requestAnimationFrame((now) => this.#play(now));
  }
}

export function closedBookArea({ height, width, x, y }: Area): Area {
  const { closed } = zoomsFor({ height, width });
  const size = { height: bookPage.height * closed, width: bookPage.width * closed };
  return {
    ...size,
    x: x + (width - size.width) / 2,
    y: y + (height - size.height) / 2 - closed * 2,
  };
}

function poseAt(size: ScreenSize, openness: number, swing: number): BookPose {
  const { closed, open } = zoomsFor(size);
  const turn = Math.sin(openness * Math.PI);
  const zoom = mix(closed, open, openness) * (1 - 0.26 * turn);
  return {
    base: size.height / 2 + 123 * zoom + 22 * turn,
    openness,
    pitch: mix(0.12, 0.2, openness),
    shift: mix(-bookPage.width / 2, 0, openness),
    yaw: mix(-0.1, swing * 0.055, openness),
    zoom,
  };
}

function zoomsFor({ height, width }: ScreenSize): BookZooms {
  const open = Math.min(
    LARGEST_ZOOM,
    (width - 12) / (bookPage.width * 2 + 7),
    (height - 24) / (bookPage.height * 1.1),
  );
  return { closed: Math.min(open * 1.3, (height - 44) / (bookPage.height * 1.05)), open };
}

type BookZooms = { closed: number; open: number };

export type FilmLook = {
  isFinished: boolean;
  names: ReadonlyArray<FilmName>;
  titleLines: ReadonlyArray<string>;
};
