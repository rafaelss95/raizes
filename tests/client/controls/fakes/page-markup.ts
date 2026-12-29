import { ControlElement } from '#tests/client/controls/fakes/control-element';
import { FakeOption } from '#tests/client/controls/fakes/fake-option';
import { FakeSelect } from '#tests/client/controls/fakes/fake-select';

const ATTRIBUTE_PATTERN = /(?<name>[\w-]+)(?:="(?<value>[^"]*)")?/gu;
const PIECE_PATTERN =
  /<(?<end>\/?)(?<tag>[a-z][a-z\d]*)(?<attributes>[^>]*?)(?<isEmpty>\/?)>|(?<text>[^<]+)/gu;

export function fillFromMarkup(root: ControlElement, markup: string): void {
  let parent = root;
  for (const { groups = {} } of markup.matchAll(PIECE_PATTERN)) {
    const { attributes = '', end, isEmpty, tag, text = '' } = groups;
    if (tag == null) {
      addText(parent, text);
    } else if (end === '/') {
      parent = parent.parent instanceof ControlElement ? parent.parent : root;
    } else {
      const element = newElement(tag, attributesIn(attributes));
      parent.append(element);
      parent = isEmpty === '/' ? parent : element;
    }
  }
}

export function newElement(
  tag: string,
  attributes: ReadonlyMap<string, string> = new Map(),
): ControlElement {
  switch (tag) {
    case 'option':
      return new FakeOption('', attributes.get('value'));
    case 'select':
      return new FakeSelect(attributes);
    default:
      return new ControlElement(tag, attributes);
  }
}

function addText(parent: ControlElement, text: string): void {
  if (text.trim().length > 0) {
    const node = new ControlElement('#text');
    node.textContent = text;
    parent.append(node);
  }
}

function attributesIn(text: string): ReadonlyMap<string, string> {
  const attributes = new Map<string, string>();
  for (const { groups = {} } of text.matchAll(ATTRIBUTE_PATTERN)) {
    attributes.set(groups.name ?? '', groups.value ?? '');
  }
  return attributes;
}
