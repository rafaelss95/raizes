import { ControlElement } from '#tests/client/controls/fakes/control-element';

export class FakeOption extends ControlElement {
  readonly isSelected: boolean;

  constructor(text = '', value = '', isSelected = false) {
    super('option', new Map([['value', value]]));
    this.isSelected = isSelected;
    this.textContent = text;
  }
}
