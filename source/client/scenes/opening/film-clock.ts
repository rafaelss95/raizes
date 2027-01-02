import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import { MARK_DRAWING_IN_SECONDS } from '#source/client/design-system/mark-strokes';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';

const MARK_TIME_IN_MILLISECONDS = 3500;
const MILLISECONDS_PER_SECOND = 1000;
export const SHARPEST = 2;

export enum MarkMoment {
  DRAWING = 'drawing',
  DRAWN = 'drawn',
  GONE = 'gone',
}

export class FilmClock {
  #elapsed = 0;
  #lastFrame: number | null = null;
  #markStart: number | null = null;
  #pace: FramePace = { sharpness: SHARPEST, slowFrameCount: 0 };

  get elapsed(): number {
    return this.#elapsed;
  }

  get sharpness(): number {
    return this.#pace.sharpness;
  }

  advance(now: number): void {
    const elapsed = now - (this.#lastFrame ?? now);
    this.#pace = adjustedPace(this.#pace, elapsed);
    this.#elapsed += filmSeconds(elapsed);
    this.#lastFrame = now;
  }

  goTo(elapsed: number): void {
    this.#elapsed = elapsed;
    this.#lastFrame = null;
  }

  markMoment(now: number, last: MarkMoment): MarkMoment {
    this.#markStart ??= now;
    const elapsed = now - this.#markStart;
    if (elapsed < MARK_DRAWING_IN_SECONDS * MILLISECONDS_PER_SECOND) {
      return MarkMoment.DRAWING;
    }
    return last === MarkMoment.DRAWING || elapsed < MARK_TIME_IN_MILLISECONDS
      ? MarkMoment.DRAWN
      : MarkMoment.GONE;
  }
}
