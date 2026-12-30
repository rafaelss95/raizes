import { ControlElement } from '#tests/client/controls/fakes/control-element';
import { FakeOption } from '#tests/client/controls/fakes/fake-option';
import { FakeSelect } from '#tests/client/controls/fakes/fake-select';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';

export function newElement(
  tag: string,
  attributes: ReadonlyMap<string, string> = new Map(),
): ControlElement {
  switch (tag) {
    case 'canvas':
      return new FakeCanvas(tag, attributes);
    case 'option':
      return new FakeOption('', attributes.get('value'), attributes.has('selected'));
    case 'select':
      return new FakeSelect(attributes);
  }
  return new ControlElement(tag, attributes);
}
