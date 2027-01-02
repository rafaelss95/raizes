import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const UPPERCASE_PATTERN = /[A-Z]/gu;

export function completeElement(element: AttributedElement): void {
  reflectHidden(element);
  gatherText(element);
  completeClassList(element);
  reflectData(element);
  completeStyle(element.style);
}

function attributeOf(name: string | symbol): string {
  const words = String(name).replaceAll(UPPERCASE_PATTERN, (letter) => `-${letter.toLowerCase()}`);
  return `data-${words}`;
}

function changeAll(change: ChangeClass): (...names: ReadonlyArray<string>) => void {
  return (...names) => {
    for (const name of names) {
      change(name);
    }
  };
}

function completeClassList({ classList }: AttributedElement): void {
  const { add, contains, remove } = classList;
  Object.assign(classList, {
    add: changeAll(add),
    remove: changeAll(remove),
    toggle: (name: string, isOn = !contains(name)): boolean => {
      (isOn ? add : remove)(name);
      return isOn;
    },
  });
}

function completeStyle(style: Record<string, string>): void {
  Object.defineProperties(style, {
    removeProperty: {
      value: (name: string): void => {
        Reflect.deleteProperty(style, name);
      },
    },
    setProperty: {
      value: (name: string, value: string): void => {
        Object.assign(style, { [name]: value });
      },
    },
  });
}

function gatherText(element: AttributedElement): void {
  let ownText = '';
  Object.defineProperty(element, 'textContent', {
    get: () => [ownText, ...element.children.map(({ textContent }) => textContent)].join(''),
    set: (text: string | null) => {
      element.children.splice(0);
      ownText = text ?? '';
    },
  });
}

function reflectData(element: AttributedElement): void {
  const value = new Proxy<Record<string, string>>(
    {},
    {
      deleteProperty: (_target, name): boolean => {
        element.removeAttribute(attributeOf(name));
        return true;
      },
      get: (_target, name): string | undefined => element.attributes.get(attributeOf(name)),
      set: (_target, name, text): boolean => {
        element.setAttribute(attributeOf(name), String(text));
        return true;
      },
    },
  );
  Object.defineProperty(element, 'dataset', { value });
}

function reflectHidden(element: AttributedElement): void {
  Object.defineProperty(element, 'hidden', {
    get: () => element.hasAttribute('hidden'),
    set: (isHidden: boolean) => {
      element.toggleAttribute('hidden', isHidden);
    },
  });
}

type AttributeChanges = {
  hasAttribute: (name: string) => boolean;
  removeAttribute: (name: string) => void;
  toggleAttribute: (name: string, isOn: boolean) => void;
};

type AttributedElement = AttributeChanges & FakeElement;

type ChangeClass = (name: string) => void;
