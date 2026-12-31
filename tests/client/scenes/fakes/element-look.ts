import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

export const anyValue = Symbol('any value');
const UPPERCASE_PATTERN = /[A-Z]/gu;
const tagRoles = new Map([
  ['a', 'link'],
  ['article', 'article'],
  ['button', 'button'],
  ['dialog', 'dialog'],
  ['form', 'form'],
  ['h1', 'heading'],
  ['h2', 'heading'],
  ['h3', 'heading'],
  ['img', 'img'],
  ['li', 'listitem'],
  ['option', 'option'],
  ['select', 'combobox'],
  ['textarea', 'textbox'],
]);

export function elementsLike(look: ElementLook, top: FakeElement): ReadonlyArray<FakeElement> {
  return top.children.flatMap((child) =>
    [isLike(child, look) ? child : [], elementsLike(look, child)].flat(),
  );
}

export function holderLike(look: ElementLook, element: FakeElement | null): FakeElement | null {
  return element == null || isLike(element, look) ? element : holderLike(look, element.parent);
}

function attributesOf({ attributes = {}, data = {}, part }: ElementLook): Wanted {
  const dataEntries = Object.entries({ ...data, ...(part != null && { part }) }).map(
    ([name, value]) => [`data-${kebabCase(name)}`, value] as const,
  );
  return new Map([Object.entries(attributes), dataEntries].flat());
}

function hasAttributes(element: FakeElement, look: ElementLook): boolean {
  return [...attributesOf(look)].every(([name, value]) => {
    const text = element.getAttribute(name);
    return value === anyValue ? text != null : text === value;
  });
}

function isInside(element: FakeElement, place: LookPlace): boolean {
  if (place instanceof FakeElement) {
    return element.parent != null && (element.parent === place || isInside(element.parent, place));
  }
  const look = typeof place === 'string' ? { data: { element: place } } : place;
  return holderLike(look, element.parent) != null;
}

function isLike(element: FakeElement, look: ElementLook): boolean {
  const { inside, role, tag } = look;
  return (
    isNamed(element, { role, tag }) &&
    hasAttributes(element, look) &&
    (inside == null || isInside(element, inside))
  );
}

function isNamed(element: FakeElement, { role, tag }: ElementNames): boolean {
  const isWritten = element.tag === '#text';
  return (
    !isWritten &&
    (tag ?? element.tag) === element.tag &&
    (role ?? roleOf(element)) === roleOf(element)
  );
}

function kebabCase(name: string): string {
  return name.replaceAll(UPPERCASE_PATTERN, (letter) => `-${letter.toLowerCase()}`);
}

function roleOf(element: FakeElement): string | undefined {
  return element.getAttribute('role') ?? tagRoles.get(element.tag);
}

export type ElementLook = {
  attributes?: WantedValues;
  data?: WantedValues;
  inside?: LookPlace;
  part?: string;
  role?: string;
  tag?: string;
};

type ElementNames = { role: string | undefined; tag: string | undefined };

type LookPlace = ElementLook | FakeElement | string;

type Wanted = ReadonlyMap<string, WantedValue>;

type WantedValue = string | symbol;

type WantedValues = Readonly<Record<string, WantedValue>>;
