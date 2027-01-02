import { vi } from 'vitest';

export class FakeAnimation {
  readonly cancel = vi.fn<() => void>();
  readonly commitStyles = vi.fn<() => void>();
  currentTime: number | null = null;
  readonly finished = Promise.resolve();
  playbackRate = 1;
  readonly playState = 'running';
  readonly reverse = vi.fn<() => void>();
  startTime: number | null = null;
  readonly #milliseconds: number;

  constructor({ delay = 0, duration = 0 }: FakeTiming) {
    this.#milliseconds = delay + duration;
  }

  addEventListener(_type: string, listener: () => void): void {
    callAt(performance.now() + this.#milliseconds, listener);
  }

  moveTo(startTime: number, currentTime: number): void {
    Object.assign(this, { currentTime, startTime });
  }
}

function callAt(end: number, listener: () => void): void {
  requestAnimationFrame(() => {
    if (performance.now() < end) {
      callAt(end, listener);
    } else {
      listener();
    }
  });
}

export type FakeTiming = { delay?: number; duration?: number };
