import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';

export class FakeResizeObserver {
  readonly #onResize: () => void;

  constructor(onResize: () => void) {
    this.#onResize = onResize;
  }

  observe(element: FakeElement): void {
    element.addEventListener('resize', this.#onResize);
  }
}
