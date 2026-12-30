import type { SplitName } from '#source/client/family/names';
import type { BookPose } from '#source/client/scenes/book-film/book-volume';
import type { FilmMoment } from '#source/client/scenes/book-film/film-types';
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

const CLOSING_START = 2.6;
const FILM_END = 6.6;
const LONGEST_FRAME = 0.1;
const REST_SHARE = 1.8;
const SETTLED_AT = 2.5;
const WHOLE_GROWTH = 0.994;
const growthSpeeds = { finished: 0.26, writing: 0.13 };
const seconds = { closing: 2.2, frame: 0.03, hold: 0.7, opening: 2.3, rest: 0.7, still: 10 };

export class BookFilm {
  #age = 0;
  readonly #canvas: HTMLCanvasElement;
  readonly #cover: CoverFace;
  #ending = -seconds.hold;
  #growth = 0;
  readonly #isStill = isMotionReduced();
  #isSettled = false;
  #lastFrame: number | null = null;
  readonly #pages: PageWindow;
  #pause: number | null = null;
  #request = 0;
  readonly #scale = drawingScale(3);
  #share = 0;
  readonly #size: ScreenSize;

  constructor(canvas: HTMLCanvasElement, { names, titleLines }: FilmLook) {
    const { fontFamily } = getComputedStyle(canvas);
    const scale = Math.min(this.#scale * 1.15, 3);
    const pageScale = Math.min(scale, 2.4);
    const tree = brandTree();
    this.#canvas = canvas;
    this.#cover = new CoverFace({ fontFamily, scale, titleLines }, tree);
    this.#pages = new PageWindow(tree, new PageNames(names, fontFamily, pageScale), pageScale);
    this.#size = canvasSize(canvas);
    if (this.#isStill) {
      this.#drawStill();
    } else {
      this.#wait();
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
    const closing = clamp((this.#ending - CLOSING_START) / seconds.closing);
    const openness = this.#isStill ? 1 : smoothStep(Math.min(opening, 1 - closing));
    const swing = this.#isStill ? 0 : Math.sin(this.#age * 0.55);
    if (!this.#isSettled) {
      this.#pages.draw(this.#moment(elapsed, swing));
      this.#isSettled = this.#ending >= SETTLED_AT;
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
    this.#growth = this.#share;
    this.#draw(seconds.still);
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
    const ending = this.#isStill ? 0 : this.#ending;
    const hush = smoothStep((ending - 1.1) / 1.4);
    return {
      age: this.#age,
      depth: smoothStep((this.#growth - 0.3) / 0.26) * (1 - hush),
      drain: clamp(ending / 1.6),
      elapsed,
      growth: this.#growth,
      hush,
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
    }
  }

  #wait(): void {
    this.#request = requestAnimationFrame((now) => {
      this.#play(now);
    });
  }
}

function poseAt({ height, width }: ScreenSize, openness: number, swing: number): BookPose {
  const widest = Math.min(
    1.05,
    (width - 12) / (bookPage.width * 2 + 7),
    (height - 24) / bookPage.height,
  );
  const closed = Math.min(1, (height - 44) / bookPage.height);
  const turn = Math.sin(openness * Math.PI);
  const zoom = mix(closed, widest, openness) * (1 - 0.26 * turn);
  return {
    base: height / 2 + 123 * zoom + 22 * turn,
    openness,
    pitch: mix(0.12, 0.2, openness),
    shift: mix(-bookPage.width / 2, 0, openness),
    yaw: mix(-0.1, swing * 0.055, openness),
    zoom,
  };
}

export type FilmLook = { names: ReadonlyArray<SplitName>; titleLines: ReadonlyArray<string> };
