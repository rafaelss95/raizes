import { vi } from 'vitest';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { isSelectorMatch } from '#tests/client/controls/fakes/selector-match';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const stoppedEvents = new WeakSet<object>();

export class ControlElement extends FakeElement {
  override bounds = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 };
  files: ReadonlyArray<File> = [];
  offsetWidth = 0;
  scrollHeight = 0;
  title = '';
  type = '';
  readonly blur = vi.fn<() => void>();
  readonly scrollIntoView = vi.fn<() => void>();
  readonly states = new Set<string>();
  readonly #captures: CaptureListener[] = [];
  #className = '';
  #value = '';

  constructor(tag = 'div', attributes: ReadonlyMap<string, string> = new Map()) {
    super(tag, attributes);
    this.#className = attributes.get('class') ?? '';
    this.#value = attributes.get('value') ?? '';
    reflectHidden(this);
    gatherText(this);
    completeClassList(this);
    completeStyle(this.style);
  }

  get ariaLabel(): string | null {
    return this.getAttribute('aria-label');
  }

  get ariaSelected(): string | null {
    return this.getAttribute('aria-selected');
  }

  get childNodes(): ReadonlyArray<FakeElement> {
    return this.children;
  }

  get className(): string {
    return this.#className;
  }

  set className(names: string) {
    for (const name of this.#className.split(' ')) {
      this.classList.remove(name);
    }
    for (const name of names.split(' ')) {
      this.classList.add(name);
    }
    this.#className = names;
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(isDisabled: boolean) {
    this.toggleAttribute('disabled', isDisabled);
  }

  get id(): string {
    return this.getAttribute('id') ?? '';
  }

  set id(id: string) {
    this.setAttribute('id', id);
  }

  get nextSibling(): FakeElement | null {
    const siblings = this.parent?.children ?? [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
  }

  get parentElement(): FakeElement | null {
    return this.parent;
  }

  get parentNode(): FakeElement | null {
    return this.parent;
  }

  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    this.#value = value;
  }

  override addEventListener(
    type: string,
    listener: FakeListener,
    options: ListenerOptions = false,
  ): void {
    if (options === true || (typeof options === 'object' && options.capture === true)) {
      this.#captures.push({ listener, type });
    } else {
      super.addEventListener(type, listener);
    }
  }

  after(...elements: ReadonlyArray<ControlElement>): void {
    const { nextSibling, parent } = this;
    for (const element of elements) {
      element.placeIn(parent, nextSibling);
    }
  }

  override append(...elements: ReadonlyArray<FakeElement>): void {
    for (const element of elements) {
      detach(element);
      super.append(element);
    }
  }

  before(element: ControlElement): void {
    element.placeIn(this.parent, this);
  }

  click(): void {
    this.fire('click');
  }

  cloneNode(): ControlElement {
    const copy = new ControlElement(this.tag, this.attributes);
    const copies = this.children.flatMap((child) =>
      child instanceof ControlElement ? [child.cloneNode()] : [],
    );
    copy.append(...copies);
    copy.textContent = copies.length === 0 ? this.textContent : '';
    return copy;
  }

  contains(element: FakeElement | null): boolean {
    return element != null && (element === this || this.contains(element.parent));
  }

  dispatchEvent({ type }: Event): void {
    this.fire(type);
  }

  override fire(type: string, details: Readonly<Record<string, unknown>> = {}): void {
    const event = {
      cancelable: true,
      preventDefault: vi.fn<() => void>(),
      stopImmediatePropagation: stopEvent,
      stopPropagation: stopEvent,
      target: this,
      ...details,
    };
    this.#capture(type, event);
    this.receive(type, event);
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  insertBefore(element: ControlElement, next: FakeElement | null): void {
    element.placeIn(this, next);
  }

  override matches(selector: string): boolean {
    return isSelectorMatch(this, selector);
  }

  placeIn(parent: FakeElement | null, next: FakeElement | null): void {
    detach(this);
    const siblings = parent?.children ?? [];
    const index = next == null ? siblings.length : siblings.indexOf(next);
    siblings.splice(index, 0, this);
    this.parent = parent;
  }

  override receive(type: string, event: object): void {
    if (!stoppedEvents.has(event)) {
      super.receive(type, event);
    }
  }

  remove(): void {
    detach(this);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  override replaceChildren(...elements: ReadonlyArray<FakeElement | string>): void {
    this.children.length = 0;
    this.textContent = '';
    this.append(...elements.filter((element) => element instanceof FakeElement));
  }

  toggleAttribute(name: string, isOn: boolean): void {
    if (isOn) {
      this.setAttribute(name, '');
    } else {
      this.removeAttribute(name);
    }
  }

  #capture(type: string, event: object): void {
    if (this.parent instanceof ControlElement) {
      this.parent.#capture(type, event);
    }
    for (const capture of this.#captures) {
      if (capture.type === type && !stoppedEvents.has(event)) {
        capture.listener(event);
      }
    }
  }
}

function completeClassList({ classList }: ControlElement): void {
  const { add, contains, remove } = classList;
  Object.assign(classList, {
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

function detach(element: FakeElement): void {
  const siblings = element.parent?.children ?? [];
  if (siblings.includes(element)) {
    siblings.splice(siblings.indexOf(element), 1);
  }
  Object.assign(element, { parent: null });
}

function gatherText(element: ControlElement): void {
  let ownText = '';
  Object.defineProperty(element, 'textContent', {
    get: () => [ownText, ...element.children.map(({ textContent }) => textContent)].join(''),
    set: (text: string | null) => {
      ownText = text ?? '';
    },
  });
}

function reflectHidden(element: ControlElement): void {
  Object.defineProperty(element, 'hidden', {
    get: () => element.hasAttribute('hidden'),
    set: (isHidden: boolean) => {
      element.toggleAttribute('hidden', isHidden);
    },
  });
}

function stopEvent(this: object): void {
  stoppedEvents.add(this);
}

type CaptureListener = { listener: FakeListener; type: string };

export type ListenerOptions = boolean | { capture?: boolean };
