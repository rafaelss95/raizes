import { ControlElement } from '#tests/client/controls/fakes/control-element';

export class FakePhoto extends ControlElement {
  #address = '';

  constructor() {
    super('img');
  }

  get src(): string {
    return this.#address;
  }

  set src(address: string) {
    this.#address = address;
    this.fire('load');
  }
}
