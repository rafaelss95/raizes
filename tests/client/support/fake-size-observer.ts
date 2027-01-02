export class FakeSizeObserver {
  static readonly #listeners = new Set<() => void>();
  readonly #listener: () => void;

  constructor(listener: () => void) {
    this.#listener = listener;
  }

  static resize(): void {
    for (const listener of FakeSizeObserver.#listeners) {
      listener();
    }
  }

  observe(): void {
    FakeSizeObserver.#listeners.add(this.#listener);
  }

  unobserve(): void {
    FakeSizeObserver.#listeners.delete(this.#listener);
  }
}
