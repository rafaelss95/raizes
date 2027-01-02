import type { ControlElement } from '#tests/client/controls/fakes/control-element';

const PLATFORM_STOP = 'disconnect';

export class FakeMutationObserver {
  #element: ControlElement | null = null;
  readonly #onMutation: () => void;

  constructor(onMutation: () => void) {
    this.#onMutation = onMutation;
  }

  [PLATFORM_STOP](): void {
    this.#element?.removeEventListener('mutation', this.#onMutation);
    this.#element = null;
  }

  observe(element: ControlElement): void {
    this.#element = element;
    element.addEventListener('mutation', this.#onMutation);
  }
}
