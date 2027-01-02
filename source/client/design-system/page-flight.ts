import type { useAnimate } from 'motion/react-mini';
import type { SpringState } from '#source/client/design-system/spring';
import { gentleEasing } from '#source/client/design-system/easing';
import { noop } from '#source/client/design-system/noop';
import { springState } from '#source/client/design-system/spring';

const LIFT = 'translateY(-14px) scale(1.14) rotate(-3deg)';
const LIFT_PEAK = 0.3;
const liftTimes = [0, LIFT_PEAK, 1];
const MILLISECONDS_IN_SECOND = 1000;
const RESTING = 'translateY(0px) scale(1) rotate(0deg)';
const STEP_COUNT = 40;

export class PageFlight {
  #flight: Flight | null = null;
  #isLifted = false;
  #place: PageSpot | null = null;

  fly(move: PageMove, gear: FlightGear): void {
    const isThere =
      this.#place != null && placeTransform(this.#place) === placeTransform(move.place);
    if (!isThere) {
      this.#leave(move, gear);
    }
    if (this.#flight == null) {
      gear.onArrive();
    }
  }

  place(page: HTMLElement, { height, layer, width }: PageLook): void {
    Object.assign(page.style, { height: `${String(height)}px`, width: `${String(width)}px` });
    if (layer != null) {
      Object.assign(page.style, { zIndex: String(layer) });
    }
  }

  async #follow(flight: Flight, onArrive: () => void): Promise<void> {
    this.#flight = flight;
    await flight.flying;
    if (this.#flight === flight) {
      this.#flight = null;
      onArrive();
    }
  }

  async #lift(lifting: Flying): Promise<void> {
    this.#isLifted = true;
    await lifting;
    this.#isLifted = false;
  }

  #leave(move: PageMove, { animate, isStill, onArrive, page, sheet }: FlightGear): void {
    const start = this.#motion();
    const delay = this.#flight == null ? move.delay : 0;
    const isLifting = this.#flight == null && move.isLifted && !this.#isLifted;
    this.#flight?.flying.cancel();
    this.#flight = null;
    this.#place = move.place;
    Object.assign(page.style, { transform: placeTransform(move.place) });
    if (start == null || move.duration === 0 || isStill) {
      return;
    }
    const timing = { delay: inSeconds(delay), duration: inSeconds(move.duration) };
    if (isLifting) {
      const lifting = animate(sheet, { transform: [RESTING, LIFT, RESTING] }, liftTiming(timing));
      this.#lift(lifting).catch(noop);
    }
    const path = { duration: move.duration, goal: move.place, start };
    const flying = animate(page, { transform: framesOf(path) }, { ...timing, ease: 'linear' });
    this.#follow({ ...path, delay, flying }, onArrive).catch(noop);
  }

  #motion(): PageMotion | null {
    const flight = this.#flight;
    if (flight == null) {
      return this.#place == null ? null : stillMotion(this.#place);
    }
    const elapsed = flight.flying.time * MILLISECONDS_IN_SECOND - flight.delay;
    return motionAt(flight, Math.max(0, elapsed));
  }
}

function framesOf(path: FlightPath): string[] {
  return Array.from({ length: STEP_COUNT + 1 }, (_frame, step) =>
    placeTransform(spotOf(motionAt(path, (path.duration * step) / STEP_COUNT))),
  );
}

function inSeconds(milliseconds: number): number {
  return milliseconds / MILLISECONDS_IN_SECOND;
}

function liftTiming(timing: FlightTiming): LiftTiming {
  return { ...timing, ease: gentleEasing, times: liftTimes };
}

function motionAt({ duration, goal, start }: FlightPath, elapsed: number): PageMotion {
  const along = (axis: keyof PageSpot): SpringState => {
    const { value, velocity } = start[axis];
    return springState({ duration, goal: goal[axis], start: value, velocity }, elapsed);
  };
  return { scale: along('scale'), turn: along('turn'), x: along('x'), y: along('y') };
}

function placeTransform({ scale, turn, x, y }: PageSpot): string {
  return `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)}) rotate(${String(turn)}deg)`;
}

function spotOf({ scale, turn, x, y }: PageMotion): PageSpot {
  return { scale: scale.value, turn: turn.value, x: x.value, y: y.value };
}

function stillMotion({ scale, turn, x, y }: PageSpot): PageMotion {
  return {
    scale: { value: scale, velocity: 0 },
    turn: { value: turn, velocity: 0 },
    x: { value: x, velocity: 0 },
    y: { value: y, velocity: 0 },
  };
}

type Animate = ReturnType<typeof useAnimate>[1];

type Flight = FlightPath & FlightStart;

type FlightGear = {
  animate: Animate;
  isStill: boolean;
  onArrive: () => void;
  page: HTMLElement;
  sheet: HTMLElement;
};

type FlightPath = { duration: number; goal: PageSpot; start: PageMotion };

type FlightStart = { delay: number; flying: Flying };

type FlightTiming = { delay: number; duration: number };

type Flying = ReturnType<Animate>;

type LiftPace = { ease: typeof gentleEasing; times: number[] };

type LiftTiming = FlightTiming & LiftPace;

type PageLook = { height: number; layer: number | null; width: number };

type PageMotion = Record<keyof PageSpot, SpringState>;

export type PageMove = {
  delay: number;
  duration: number;
  isLifted: boolean;
  layer: number | null;
  place: PageSpot;
};

export type PageSpot = { scale: number; turn: number; x: number; y: number };
