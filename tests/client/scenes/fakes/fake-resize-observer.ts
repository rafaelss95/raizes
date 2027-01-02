const PLATFORM_STOP = 'disconnect';

export class FakeResizeObserver {
  #isStopped = false;
  readonly #onResize: () => void;

  constructor(onResize: () => void) {
    this.#onResize = onResize;
  }

  [PLATFORM_STOP](): void {
    this.#isStopped = true;
  }

  observe(element: Resizable): void {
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

type Resizable = { addEventListener: (type: string, listen: () => void) => void };
