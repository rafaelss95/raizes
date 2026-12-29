import { ControlElement } from '#tests/client/controls/fakes/control-element';

export class FakeOption extends ControlElement {
  constructor(text = '', value = '') {
    super('option', new Map([['value', value]]));
    this.textContent = text;
  }

  get text(): string {
    return this.textContent;
  }
}
