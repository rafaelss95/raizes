import { vi } from 'vitest';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { completeElement } from '#tests/client/controls/fakes/complete-element';
import { fillFromMarkup } from '#tests/client/controls/fakes/page-markup';
import { isSelectorMatch } from '#tests/client/controls/fakes/selector-match';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

export const TEXT_TAG = '#text';
const endedEvents = new WeakSet<object>();
const stoppedEvents = new WeakSet<object>();

export enum NodeKind {
  DOCUMENT = 9,
  ELEMENT = 1,
  TEXT = 3,
}

export class ControlElement extends FakeElement {
  static create: ElementMaker = (tag, attributes) => new ControlElement(tag, attributes);
  override bounds = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 };
  files: ReadonlyArray<File> = [];
  offsetLeft = 0;
  offsetWidth = 0;
  scrollHeight = 0;
  title = '';
  type = '';
  readonly blur = vi.fn<() => void>();
  readonly scrollIntoView = vi.fn<() => void>();
  readonly states = new Set<string>();
  readonly #captures: CaptureListener[] = [];
  readonly #removed = new WeakSet<FakeListener>();
  #className = '';
  #value = '';

  constructor(tag = 'div', attributes: ReadonlyMap<string, string> = new Map()) {
    super(tag, attributes);
    this.#className = attributes.get('class') ?? '';
    this.#value = attributes.get('value') ?? '';
    completeElement(this);
  }

  get ariaLabel(): string | null {
    return this.getAttribute('aria-label');
  }

  get ariaSelected(): string | null {
    return this.getAttribute('aria-selected');
  }

  get childElementCount(): number {
    return this.elements.length;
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

  get elements(): ReadonlyArray<FakeElement> {
    return this.children.filter((child) => child.tag !== TEXT_TAG);
  }

  get form(): FakeElement | null {
    return this.nearestMatch('form');
  }

  get id(): string {
    return this.getAttribute('id') ?? '';
  }

  set id(id: string) {
    this.setAttribute('id', id);
  }

  override get innerHTML(): string {
    return this.textContent;
  }

  override set innerHTML(markup: string) {
    for (const child of this.children.toReversed()) {
      detach(child);
    }
    this.scrollTop = 0;
    this.textContent = '';
    fillFromMarkup(this, markup, ControlElement.create);
  }

  get maxLength(): number {
    return Number(this.getAttribute('maxlength') ?? -1);
  }

  get firstChild(): FakeElement | null {
    return this.children.at(0) ?? null;
  }

  get lastChild(): FakeElement | null {
    return this.children.at(-1) ?? null;
  }

  get nodeName(): string {
    return this.tag === TEXT_TAG ? TEXT_TAG : this.tag.toUpperCase();
  }

  get nodeType(): number {
    return this.tag === TEXT_TAG ? NodeKind.TEXT : NodeKind.ELEMENT;
  }

  get nodeValue(): string {
    return this.textContent;
  }

  set nodeValue(text: string) {
    this.textContent = text;
  }

  get ownerDocument(): Document {
    return document;
  }

  get tagName(): string {
    return this.nodeName;
  }

  get nextElementSibling(): FakeElement | null {
    const siblings = this.parent instanceof ControlElement ? this.parent.elements : [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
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

  get text(): string {
    return this.textContent;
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
      super.addEventListener(type, (event) => {
        const isEnded = typeof event === 'object' && event != null && endedEvents.has(event);
        if (!isEnded && !this.#removed.has(listener)) {
          listener(event);
        }
      });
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

  appendChild(element: ControlElement): ControlElement {
    element.placeIn(this, null);
    return element;
  }

  before(element: ControlElement): void {
    element.placeIn(this.parent, this);
  }

  click(): void {
    this.fire('click');
  }

  cloneNode(): ControlElement {
    const copy = ControlElement.create(this.tag, this.attributes);
    const copies = this.children.flatMap((child) =>
      child instanceof ControlElement ? [child.cloneNode()] : [],
    );
    copy.textContent = copies.length === 0 ? this.textContent : '';
    copy.append(...copies);
    return copy;
  }

  close(): void {
    this.removeAttribute('open');
    this.fire('close');
  }

  override contains(element: FakeElement | null): boolean {
    return element != null && (element === this || this.contains(element.parent));
  }

  dispatchEvent({ type }: Event): void {
    this.fire(type);
  }

  override fire(type: string, details: Readonly<Record<string, unknown>> = {}): void {
    const event = {
      cancelable: true,
      preventDefault: vi.fn<() => void>(),
      stopImmediatePropagation: endEvent,
      stopPropagation: stopEvent,
      target: this,
      type,
      ...details,
    };
    this.#capture(type, event);
    this.receive(type, event);
  }

  insertBefore(element: ControlElement, next: FakeElement | null): void {
    element.placeIn(this, next);
  }

  insertAdjacentHTML(place: string, markup: string): void {
    const holder = new ControlElement(this.tag);
    fillFromMarkup(holder, markup, ControlElement.create);
    const { nextSibling, parent } = this;
    const [first = null] = this.children;
    const places = new Map<string, readonly [FakeElement | null, FakeElement | null]>([
      ['afterbegin', [this, first]],
      ['afterend', [parent, nextSibling]],
      ['beforebegin', [parent, this]],
      ['beforeend', [this, null]],
    ]);
    const [target, next] = places.get(place) ?? [this, null];
    const added = holder.children.filter((child) => child instanceof ControlElement);
    for (const child of added) {
      child.placeIn(target, next);
    }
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

  prepend(...elements: ReadonlyArray<ControlElement>): void {
    const [first = null] = this.children;
    for (const element of elements) {
      element.placeIn(this, first);
    }
  }

  override receive(type: string, event: object): void {
    if (!stoppedEvents.has(event)) {
      super.receive(type, event);
    }
  }

  remove(): void {
    detach(this);
  }

  removeChild(element: ControlElement): ControlElement {
    detach(element);
    return element;
  }

  removeEventListener(_type: string, listener: FakeListener): void {
    this.#removed.add(listener);
  }

  override replaceChildren(...elements: ReadonlyArray<FakeElement | string>): void {
    this.textContent = '';
    this.append(...elements.map((element) => nodeOf(element)));
  }

  replaceWith(element: ControlElement): void {
    this.before(element);
    this.remove();
  }

  requestSubmit(): void {
    this.fire('submit');
  }

  override setAttribute(name: string, value: unknown): void {
    const text = String(value);
    super.setAttribute(name, text);
    if (name === 'class') {
      this.className = text;
    }
  }

  showModal(): void {
    this.setAttribute('open', '');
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
      if (capture.type !== type || stoppedEvents.has(event)) {
        continue;
      }
      capture.listener(event);
    }
  }
}

function detach(element: FakeElement): void {
  const siblings = element.parent?.children ?? [];
  if (siblings.includes(element)) {
    siblings.splice(siblings.indexOf(element), 1);
  }
  Object.assign(element, { parent: null });
}

function endEvent(this: object): void {
  endedEvents.add(this);
  stoppedEvents.add(this);
}

function nodeOf(content: FakeElement | string): FakeElement {
  if (content instanceof FakeElement) {
    return content;
  }
  const node = new ControlElement(TEXT_TAG);
  node.textContent = content;
  return node;
}

function stopEvent(this: object): void {
  stoppedEvents.add(this);
}

type CaptureListener = { listener: FakeListener; type: string };

export type ElementMaker = (
  tag: string,
  attributes?: ReadonlyMap<string, string>,
) => ControlElement;

export type ListenerOptions = boolean | ListenerPhase;

type ListenerPhase = { capture?: boolean };
