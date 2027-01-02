export class Store<T> {
  readonly #first: T;
  readonly #listeners = new Set<() => void>();
  #value: T;

  constructor(value: T) {
    this.#first = value;
    this.#value = value;
  }

  change(value: T): void {
    if (Object.is(value, this.#value)) {
      return;
    }
    this.#value = value;
    for (const listener of this.#listeners) {
      listener();
    }
  }

  current(): T {
    return this.#value;
  }

  first(): T {
    return this.#first;
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
}
