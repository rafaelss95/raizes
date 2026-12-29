import type { ControlElement } from '#tests/client/controls/fakes/control-element';

export class FakeMutationObserver {
  readonly #onMutation: () => void;

  constructor(onMutation: () => void) {
    this.#onMutation = onMutation;
  }

  observe(element: ControlElement): void {
    element.addEventListener('mutation', this.#onMutation);
  }
}
