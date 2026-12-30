import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';

export class FakeResizeObserver {
  #isStopped = false;
  readonly #onResize: () => void;

  constructor(onResize: () => void) {
    this.#onResize = onResize;
  }

  observe(element: FakeElement): void {
    element.addEventListener('resize', () => {
      if (!this.#isStopped) {
        this.#onResize();
      }
    });
  }

  unobserve(): void {
    this.#isStopped = true;
  }
}
