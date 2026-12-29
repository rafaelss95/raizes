import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';

export class FakeAppearanceObserver {
  static #last: FakeAppearanceObserver | null = null;
  readonly observed = new Set<FakeElement>();
  readonly #onChange: (appearances: ReadonlyArray<Appearance>) => void;

  constructor(onChange: (appearances: ReadonlyArray<Appearance>) => void) {
    this.#onChange = onChange;
    FakeAppearanceObserver.#last = this;
  }

  static forget(): void {
    FakeAppearanceObserver.#last = null;
  }

  static last(): FakeAppearanceObserver | null {
    return FakeAppearanceObserver.#last;
  }

  appear(isIntersecting: boolean): void {
    this.#onChange([...this.observed].map((target) => ({ isIntersecting, target })));
  }

  disconnect(): void {
    this.observed.clear();
  }

  observe(element: FakeElement): void {
    this.observed.add(element);
  }

  unobserve(element: FakeElement): void {
    this.observed.delete(element);
  }
}

type Appearance = { isIntersecting: boolean; target: FakeElement };
