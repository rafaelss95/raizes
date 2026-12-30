import { vi } from 'vitest';

export class FakeAnimation {
  readonly cancel = vi.fn<() => void>();
  readonly commitStyles = vi.fn<() => void>();
  readonly finished = Promise.resolve();
  playbackRate = 1;
  readonly playState = 'running';
  readonly reverse = vi.fn<() => void>();
  readonly #milliseconds: number;

  constructor({ delay = 0, duration = 0 }: FakeTiming) {
    this.#milliseconds = delay + duration;
  }

  addEventListener(_type: string, listener: () => void): void {
    callAt(performance.now() + this.#milliseconds, listener);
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
