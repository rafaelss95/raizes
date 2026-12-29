import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const COMMA_PATTERN = /,\s*/u;
const PART_PATTERN =
  /:not\((?<refused>[^)]*)\)|\[(?<attribute>[\w-]+)(?:="?(?<value>[^"\]]*)"?)?\]|(?<mark>[#.:]?)(?<name>[\w-]+)/gu;
const readSelectors = new Map<string, SelectorPaths>();

export function isSelectorMatch(element: SelectableElement, selector: string): boolean {
  const paths = readSelectors.get(selector) ?? readSelector(selector);
  readSelectors.set(selector, paths);
  return element.tag !== '#text' && paths.some((path) => isPathMatch(element, path));
}

function isNameMatch(element: SelectableElement, mark: string, name: string): boolean {
  switch (mark) {
    case '#':
      return element.getAttribute('id') === name;
    case '.':
      return element.classList.contains(name);
    case ':':
      return isStateMatch(element, name);
  }
  return element.tag === name;
}

function isPartMatch(element: SelectableElement, part: SelectorPart): boolean {
  const { attribute, mark = '', name = '', refused, value } = part;
  if (refused != null) {
    return !isSelectorMatch(element, refused);
  }
  if (attribute != null) {
    return value == null
      ? element.getAttribute(attribute) != null
      : element.getAttribute(attribute) === value;
  }
  return isNameMatch(element, mark, name);
}

function isPathMatch(element: SelectableElement, path: ReadonlyArray<SelectorStep>): boolean {
  const [own, ...outer] = path;
  if (own?.every((part) => isPartMatch(element, part)) !== true) {
    return false;
  }
  return outer.length === 0 || isInsidePath(element.parent, outer);
}

function isInsidePath(element: FakeElement | null, path: ReadonlyArray<SelectorStep>): boolean {
  if (element == null) {
    return false;
  }
  return (
    (isSelectable(element) && isPathMatch(element, path)) || isInsidePath(element.parent, path)
  );
}

function isSelectable(element: FakeElement): element is SelectableElement {
  return 'states' in element;
}

function readSelector(selector: string): SelectorPaths {
  return selector.split(COMMA_PATTERN).map((path) =>
    path
      .split(' ')
      .toReversed()
      .map((step) => [...step.matchAll(PART_PATTERN)].map(({ groups = {} }) => groups)),
  );
}

function isStateMatch(element: SelectableElement, name: string): boolean {
  switch (name) {
    case 'focus':
      return FakeElement.focused === element;
    case 'last-child':
      return element.parent?.children.at(-1) === element;
  }
  return element.states.has(name);
}

type ElementStates = { readonly states: ReadonlySet<string> };

export type SelectableElement = ElementStates & FakeElement;

type SelectorPaths = ReadonlyArray<ReadonlyArray<SelectorStep>>;

type SelectorStep = ReadonlyArray<SelectorPart>;

type SelectorPart = Readonly<Partial<Record<string, string>>>;
