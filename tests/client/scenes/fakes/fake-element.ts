import { vi } from 'vitest';
import type { FakeTiming } from '#tests/client/scenes/fakes/fake-animation';
import { FakeAnimation } from '#tests/client/scenes/fakes/fake-animation';

const ATTRIBUTE_PATTERN = /([\w-]+)="([^"]*)"/gu;
const ATTRIBUTE_SELECTOR_PATTERN = /^\[(?<name>[\w-]+)(?:="(?<value>[^"]*)")?\]$/u;
const DATA_PREFIX = 'data-';
const EVERY_TAG_PATTERN = /<[^>]*>/gu;
const HYPHEN_PATTERN = /-[a-z]/gu;
const TAG_PATTERN = /<([a-z]\w*)([^>]*)>/gu;

export class FakeElement {
  static focused: FakeElement | null = null;
  bounds: FakeBounds = { bottom: 700, left: 0, top: 500 };
  clientHeight = 600;
  clientWidth = 1000;
  hidden = true;
  href = '';
  isConnected = true;
  offsetHeight = 0;
  offsetTop = 0;
  parent: FakeElement | null = null;
  scrollLeft = 0;
  scrollTop = 0;
  scrollWidth = 100;
  textContent = '';
  readonly animate = vi.fn<FakeAnimate>((_frames, options = {}) => new FakeAnimation(options));
  readonly attributes: Map<string, string>;
  readonly children: FakeElement[] = [];
  readonly classList: FakeClassList;
  readonly dataset: Record<string, string> = {};
  readonly getAnimations = vi.fn<() => ReadonlyArray<object>>(() => []);
  readonly scrollBy = vi.fn<() => void>();
  readonly scrollTo = vi.fn<() => void>();
  readonly style: Record<string, string> = {};
  readonly tag: string;
  readonly #listeners = new Map<string, ReadonlyArray<FakeListener>>();

  constructor(tag = 'div', attributes: ReadonlyMap<string, string> = new Map()) {
    this.tag = tag;
    this.attributes = new Map(attributes);
    this.classList = newClassList(attributes.get('class') ?? '');
    for (const [name, value] of attributes) {
      if (!name.startsWith(DATA_PREFIX)) {
        continue;
      }
      const written = name.slice(DATA_PREFIX.length);
      this.dataset[written.replaceAll(HYPHEN_PATTERN, (pair) => pair.slice(1).toUpperCase())] =
        value;
    }
  }

  get innerHTML(): string {
    return this.textContent;
  }

  set innerHTML(html: string) {
    this.children.length = 0;
    for (const [, tag, text = ''] of html.matchAll(TAG_PATTERN)) {
      const attributes = new Map<string, string>();
      for (const [, name = '', value = ''] of text.matchAll(ATTRIBUTE_PATTERN)) {
        attributes.set(name, value);
      }
      this.append(new FakeElement(tag, attributes));
    }
    this.textContent = html.replaceAll(EVERY_TAG_PATTERN, '');
  }

  addEventListener(type: string, listener: FakeListener): void {
    this.#listeners.set(type, [this.#listeners.get(type) ?? [], listener].flat());
  }

  getRootNode(): Document {
    return document;
  }

  append(child: FakeElement): void {
    Object.assign(child, { parent: this });
    this.children.push(child);
  }

  allMatches(selector: string): ReadonlyArray<FakeElement> {
    const found: FakeElement[] = [];
    this.collectMatches(selector, found);
    return found;
  }

  closest(selector: string): FakeElement | null {
    return this.nearestMatch(selector);
  }

  collectMatches(selector: string, found: FakeElement[]): void {
    for (const child of this.children) {
      if (child.matches(selector)) {
        found.push(child);
      }
      child.collectMatches(selector, found);
    }
  }

  fire(type: string, details: Readonly<Record<string, unknown>> = {}): void {
    this.receive(type, {
      preventDefault: vi.fn<() => void>(),
      stopImmediatePropagation: vi.fn<() => void>(),
      target: this,
      ...details,
    });
  }

  contains(other: FakeElement | null): boolean {
    return other === this || (other?.parent != null && this.contains(other.parent));
  }

  firstMatch(selector: string): FakeElement | null {
    const [element = null] = this.allMatches(selector);
    return element;
  }

  focus(): void {
    FakeElement.focused = this;
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  getBoundingClientRect(): FakeBounds {
    return this.bounds;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  matches(selector: string): boolean {
    const name = selector.slice(1);
    if (selector.startsWith('.')) {
      return this.classList.contains(name);
    }
    const attribute = ATTRIBUTE_SELECTOR_PATTERN.exec(selector)?.groups;
    if (attribute == null) {
      return this.tag === selector;
    }
    const value = this.attributes.get(attribute.name ?? '');
    return value != null && (attribute.value ?? value) === value;
  }

  nearestMatch(selector: string): FakeElement | null {
    return this.matches(selector) ? this : (this.parent?.nearestMatch(selector) ?? null);
  }

  querySelector(selector: string): FakeElement | null {
    return this.firstMatch(selector);
  }

  querySelectorAll(selector: string): ReadonlyArray<FakeElement> {
    return this.allMatches(selector);
  }

  receive(type: string, event: unknown): void {
    for (const listener of this.#listeners.get(type) ?? []) {
      listener(event);
    }
    this.parent?.receive(type, event);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  replaceChildren(text: string): void {
    this.children.length = 0;
    this.textContent = text;
  }

  reset(): void {
    this.children.length = 0;
    this.#listeners.clear();
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
}

function newClassList(text: string): FakeClassList {
  const names = new Set(text.split(' '));
  return {
    add: (name): void => {
      names.add(name);
    },
    contains: (name): boolean => names.has(name),
    remove: (name): void => {
      names.delete(name);
    },
    toggle: (name, isOn): void => {
      if (isOn) {
        names.add(name);
      } else {
        names.delete(name);
      }
    },
  };
}

type FakeAnimate = (frames: unknown, options?: FakeTiming) => FakeAnimation;

type FakeBounds = { bottom: number; left: number; top: number };

type FakeClassList = {
  add: (name: string) => void;
  contains: (name: string) => boolean;
  remove: (name: string) => void;
  toggle: (name: string, isOn: boolean) => void;
};

export type FakeListener = (event: unknown) => void;
