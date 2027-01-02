import { ControlElement } from '#tests/client/controls/fakes/control-element';
import { FakeOption } from '#tests/client/controls/fakes/fake-option';

export class FakeSelect extends ControlElement {
  #chosen: string | null = null;

  constructor(attributes: ReadonlyMap<string, string> = new Map()) {
    super('select', attributes);
  }

  get options(): ReadonlyArray<FakeOption> {
    return this.children.filter((child) => child instanceof FakeOption);
  }

  get selectedOptions(): ChosenOptions {
    return { item: () => this.options.find(({ value }) => value === this.value) ?? null };
  }

  override get value(): string {
    const chosen =
      this.#chosen == null
        ? (this.options.find(({ isSelected }) => isSelected) ?? this.options.at(0))
        : this.options.find((option) => option.value === this.#chosen);
    return chosen?.value ?? '';
  }

  override set value(value: string) {
    this.#chosen = value;
  }
}

type ChosenOptions = { item: () => FakeOption | null };
