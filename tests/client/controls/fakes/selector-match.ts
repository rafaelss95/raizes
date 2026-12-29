import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const COMMA_PATTERN = /,\s*/u;
const PART_PATTERN =
  /:not\((?<refused>[^)]*)\)|\[(?<attribute>[\w-]+)(?:="(?<value>[^"]*)")?\]|(?<mark>[#.:]?)(?<name>[\w-]+)/gu;

export function isSelectorMatch(element: SelectableElement, selector: string): boolean {
  return selector.split(COMMA_PATTERN).some((path) => isPathMatch(element, path.split(' ')));
}

function isNameMatch(element: SelectableElement, mark: string, name: string): boolean {
  switch (mark) {
    case '#':
      return element.getAttribute('id') === name;
    case '.':
      return element.classList.contains(name);
    case ':':
      return name === 'focus' ? FakeElement.focused === element : element.states.has(name);
    default:
      return element.tag === name;
  }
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

function isPathMatch(element: SelectableElement, path: ReadonlyArray<string>): boolean {
  const own = path.at(-1) ?? '';
  const outer = path.slice(0, -1);
  const isOwnMatch = [...own.matchAll(PART_PATTERN)].every(({ groups = {} }) =>
    isPartMatch(element, groups),
  );
  return isOwnMatch && (outer.length === 0 || element.parent?.closest(outer.join(' ')) != null);
}

export type SelectableElement = FakeElement & { readonly states: ReadonlySet<string> };

type SelectorPart = Readonly<Partial<Record<string, string>>>;
