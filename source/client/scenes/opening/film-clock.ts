import type { FramePace } from '#source/client/scenes/camera/frame-pace';
import { adjustedPace, filmSeconds } from '#source/client/scenes/camera/frame-pace';

const MARK_TIME_IN_MILLISECONDS = 3500;
export const SHARPEST = 2;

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

  isMarkTime(now: number): boolean {
    this.#markStart ??= now;
    return now - this.#markStart < MARK_TIME_IN_MILLISECONDS;
  }
}
