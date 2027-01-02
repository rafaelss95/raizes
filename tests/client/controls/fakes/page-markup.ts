import type { ControlElement, ElementMaker } from '#tests/client/controls/fakes/control-element';

const ATTRIBUTE_PATTERN = /(?<name>[\w-]+)(?:="(?<value>[^"]*)")?/gu;
const ENTITY_PATTERN = /&(?:#39|amp|gt|lt|quot|rsaquo);/gu;
const PIECE_PATTERN =
  /<(?<end>\/?)(?<tag>[a-z][A-Za-z\d]*)(?<attributes>(?:\s+[\w-]+(?:="[^"]*")?)*)\s*(?<slash>\/?)>|(?<text>[^<]+)/gu;
const characters = new Map([
  ['&#39;', "'"],
  ['&amp;', '&'],
  ['&gt;', '>'],
  ['&lt;', '<'],
  ['&quot;', '"'],
  ['&rsaquo;', '\u203A'],
]);
const emptyTags = new Set(['br', 'hr', 'img', 'input', 'link', 'meta']);

export function fillFromMarkup(root: ControlElement, markup: string, create: ElementMaker): void {
  let parents = [root];
  for (const { groups = {} } of markup.matchAll(PIECE_PATTERN)) {
    const { attributes = '', end, slash, tag, text = '' } = groups;
    const [parent = root] = parents;
    if (tag == null) {
      addText(parent, text, create);
    } else if (end === '/') {
      parents = parents.slice(1);
    } else {
      const element = create(tag, attributesIn(attributes));
      parent.append(element);
      parents = slash === '/' || emptyTags.has(tag) ? parents : [element, ...parents];
    }
  }
}

function addText(parent: ControlElement, text: string, create: ElementMaker): void {
  if (text.trim().length > 0) {
    const node = create('#text');
    node.textContent = decoded(text);
    parent.append(node);
  }
}

function attributesIn(text: string): ReadonlyMap<string, string> {
  const attributes = new Map<string, string>();
  for (const { groups = {} } of text.matchAll(ATTRIBUTE_PATTERN)) {
    attributes.set(groups.name ?? '', decoded(groups.value ?? ''));
  }
  return attributes;
}

function decoded(text: string): string {
  return text.replaceAll(ENTITY_PATTERN, (entity) => characters.get(entity) ?? entity);
}
