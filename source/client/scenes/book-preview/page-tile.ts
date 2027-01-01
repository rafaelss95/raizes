import type { SpringState } from '#source/client/motion/spring';
import type { PagePlace } from '#source/client/scenes/book-preview/page-places';
import type { Sample } from '#source/client/scenes/book-preview/samples';
import type { SamplePage } from '#source/client/scenes/book/sample-page';
import {
  LoadingDrawing,
  loadingHtml,
  loadingOf,
  LoadingState,
  setLoadingState,
} from '#source/client/dialogs/loading';
import { springState } from '#source/client/motion/spring';
import { isMotionReduced } from '#source/client/page/dom';
import { tilePage } from '#source/client/scenes/book-preview/page-places';
import { canvasContext, drawingScale, newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { enlargeText, openAgainText } from '#source/client/texts/book-texts';

const LIFT = 'translateY(-14px) scale(1.14) rotate(-3deg)';
const SHARPNESS = 2;
const STEP_COUNT = 40;

export class PageTile {
  readonly art: HTMLCanvasElement;
  readonly element = document.createElement('button');
  readonly sample: Sample;
  #cover: HTMLCanvasElement | null = null;
  #flight: Flight | null = null;
  #lift: Animation | null = null;
  #page: SamplePage | null = null;
  #place: Place | null = null;
  #state = LoadingState.LOADING;

  constructor(sample: Sample) {
    const scale = drawingScale(SHARPNESS);
    this.art = newCanvas({
      height: Math.round(tilePage.height * scale),
      width: Math.round(tilePage.width * scale),
    });
    this.art.className = 'page-tile-sheet';
    this.sample = sample;
    const { element } = this;
    Object.assign(element, { className: 'page-tile', type: 'button' });
    element.dataset.part = 'page-tile';
    Object.assign(element.style, {
      height: `${String(tilePage.height)}px`,
      width: `${String(tilePage.width)}px`,
    });
    element.append(this.art);
    element.insertAdjacentHTML('beforeend', loadingHtml({ drawing: LoadingDrawing.PAPER }));
    this.#show(LoadingState.LOADING);
  }

  get isFailed(): boolean {
    return this.#state === LoadingState.FAILED;
  }

  get isMoving(): boolean {
    return this.#flight != null;
  }

  get isReady(): boolean {
    return this.#state === LoadingState.READY;
  }

  cover(sheet: HTMLCanvasElement, duration: number): void {
    sheet.classList.add('page-tile-cover', 'page-tile-sheet');
    this.#cover = sheet;
    this.element.append(sheet);
    if (!isMotionReduced()) {
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration });
    }
  }

  async draw(page: SamplePage): Promise<void> {
    if (this.#page === page) {
      return;
    }
    this.#page = page;
    const canvas = newCanvas({ height: this.art.height, width: this.art.width });
    const isWhole = await page.drawOn(canvas);
    if (this.#page !== page) {
      return;
    }
    if (isWhole) {
      this.paint(canvas);
    } else {
      this.#show(LoadingState.FAILED);
    }
  }

  async drawAgain(): Promise<boolean> {
    const page = this.#page;
    this.wait();
    if (page == null) {
      return false;
    }
    this.#page = null;
    await this.draw(page);
    return true;
  }

  fail(): void {
    const isLoading = this.#state === LoadingState.LOADING;
    if (isLoading) {
      this.#show(LoadingState.FAILED);
    }
  }

  async move(
    goal: PagePlace,
    { delay = 0, duration = 0, isLifted = false }: TileMove = {},
  ): Promise<void> {
    const place = { turn: 0, ...goal };
    const transform = placeTransform(place);
    if (this.element.style.transform === transform) {
      return;
    }
    const start = this.#motion();
    const wasMoving = this.isMoving;
    const now = this.#stop();
    this.#place = place;
    this.element.style.transform = transform;
    if (start == null || duration === 0 || isMotionReduced()) {
      return;
    }
    const isNew = !wasMoving;
    const travel = { delay: delay * Number(isNew), duration, isLifted: isNew && isLifted, now };
    await this.#travel(start, place, travel);
  }

  paint(source: HTMLCanvasElement): void {
    const { height, width } = this.art;
    canvasContext(this.art).drawImage(source, 0, 0, width, height);
    this.#show(LoadingState.READY);
  }

  uncover(): void {
    this.#cover?.remove();
    this.#cover = null;
  }

  wait(): void {
    if (this.isFailed) {
      this.#show(LoadingState.LOADING);
    }
  }

  #motion(): Motion | null {
    const flight = this.#flight;
    if (flight == null) {
      return this.#place == null ? null : motionOf(this.#place);
    }
    const elapsed = Number(flight.animation.currentTime ?? 0) - flight.delay;
    return motionAt(flight, Math.max(0, elapsed));
  }

  #show(state: LoadingState): void {
    const { title } = this.sample;
    this.#state = state;
    this.element.setAttribute(
      'aria-label',
      this.isFailed ? openAgainText(title) : enlargeText(title),
    );
    setLoadingState(loadingOf(this.element), state);
  }

  #stop(): number | null {
    const animation = this.#flight?.animation;
    const now = momentOf(animation);
    this.#flight = null;
    animation?.cancel();
    return now;
  }

  async #travel(
    start: Motion,
    goal: Place,
    { delay, duration, isLifted, now }: Travel,
  ): Promise<void> {
    const timing = { delay, duration, fill: 'backwards' } as const;
    if (isLifted && this.#lift?.playState !== 'running') {
      const frames = [{}, { offset: 0.3, transform: LIFT }, {}];
      this.#lift = this.art.animate(frames, { ...timing, easing: 'ease' });
    }
    const path = { duration, goal, start };
    const frames = Array.from({ length: STEP_COUNT + 1 }, (_frame, step) => ({
      transform: placeTransform(placeOf(motionAt(path, (duration * step) / STEP_COUNT))),
    }));
    const flight = { ...path, animation: this.element.animate(frames, timing), delay };
    this.#flight = flight;
    if (now != null) {
      flight.animation.startTime = now;
    }
    try {
      await flight.animation.finished;
    } catch {
      return;
    }
    if (this.#flight === flight) {
      this.#flight = null;
    }
  }
}

function momentOf(animation: Animation | undefined): number | null {
  if (animation?.startTime == null) {
    return null;
  }
  return Number(animation.startTime) + Number(animation.currentTime ?? 0);
}

function motionAt({ duration, goal, start }: Path, elapsed: number): Motion {
  const along = (axis: keyof Place): SpringState => {
    const { value, velocity } = start[axis];
    return springState({ duration, goal: goal[axis], start: value, velocity }, elapsed);
  };
  return { scale: along('scale'), turn: along('turn'), x: along('x'), y: along('y') };
}

function motionOf({ scale, turn, x, y }: Place): Motion {
  return {
    scale: { value: scale, velocity: 0 },
    turn: { value: turn, velocity: 0 },
    x: { value: x, velocity: 0 },
    y: { value: y, velocity: 0 },
  };
}

function placeOf({ scale, turn, x, y }: Motion): Place {
  return { scale: scale.value, turn: turn.value, x: x.value, y: y.value };
}

function placeTransform({ scale, turn, x, y }: Place): string {
  return `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)}) rotate(${String(turn)}deg)`;
}

type Flight = { animation: Animation; delay: number; duration: number; goal: Place; start: Motion };

type Motion = Record<keyof Place, SpringState>;

type Path = { duration: number; goal: Place; start: Motion };

type Place = Required<PagePlace>;

export type TileMove = { delay?: number; duration?: number; isLifted?: boolean };

type Travel = { delay: number; duration: number; isLifted: boolean; now: number | null };
