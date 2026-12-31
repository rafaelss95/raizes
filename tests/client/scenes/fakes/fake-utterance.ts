import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';

export class FakeUtterance {
  readonly text: string;
  readonly #listeners = new Map<string, FakeListener>();

  constructor(text: string) {
    this.text = text;
  }

  addEventListener(type: string, listener: FakeListener): void {
    this.#listeners.set(type, listener);
  }

  fire(type: string): void {
    this.#listeners.get(type)?.({});
  }
}
