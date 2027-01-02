import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';

export class FakeUtterance {
  readonly rate: number = 1;
  readonly text: string;
  readonly voice: object | null = null;
  readonly #listeners = new Map<string, ReadonlyArray<FakeListener>>();

  constructor(text: string) {
    this.text = text;
  }

  addEventListener(type: string, listener: FakeListener): void {
    this.#listeners.set(type, [...(this.#listeners.get(type) ?? []), listener]);
  }

  fire(type: string, details: object = {}): void {
    for (const listener of this.#listeners.get(type) ?? []) {
      listener(details);
    }
  }
}
