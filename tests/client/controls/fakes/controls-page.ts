import { vi } from 'vitest';
import type { ListenerOptions } from '#tests/client/controls/fakes/control-element';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { MissingElementError } from '#source/errors/missing-element-error';
import { ControlElement, NodeKind, TEXT_TAG } from '#tests/client/controls/fakes/control-element';
import { FakeMutationObserver } from '#tests/client/controls/fakes/fake-mutation-observer';
import { FakeOption } from '#tests/client/controls/fakes/fake-option';
import { FakePhoto } from '#tests/client/controls/fakes/fake-photo';
import { FakeStyleSheet } from '#tests/client/controls/fakes/fake-style-sheet';
import { newElement } from '#tests/client/controls/fakes/new-element';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { elementsLike } from '#tests/client/scenes/fakes/element-look';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';

const fakedTimers = [
  'cancelAnimationFrame',
  'clearInterval',
  'clearTimeout',
  'Date',
  'performance',
  'requestAnimationFrame',
  'setInterval',
  'setTimeout',
] as const;
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const APP_QUERY = '(display-mode: standalone)';
const PHONE_QUERY = '(max-width: 720px)';
const START_TIME = '2026-03-04T12:00:00';
const vectorKind = kindOf('circle', 'g', 'path', 'svg');
const page: SamplePage = {
  body: new ControlElement('body'),
  pointed: null,
  root: new ControlElement('html'),
  screen: new ControlElement('screen'),
  surface: new ControlElement('window'),
};

export function controlOf(id: string): ControlElement {
  const [element] = controlsLike({ data: { element: id } });
  if (!(element instanceof ControlElement)) {
    throw new MissingElementError(id);
  }
  return element;
}

export function controlLike(look: ElementLook): FakeElement {
  const [element] = controlsLike(look);
  if (element == null) {
    throw new MissingElementError(JSON.stringify(look));
  }
  return element;
}

export function controlsLike(look: ElementLook): ReadonlyArray<FakeElement> {
  return elementsLike(look, page.root);
}

export function fireOnScreen(type: string, size: ScreenSize): void {
  Object.assign(page.screen, size);
  page.screen.fire(type);
}

export function fireOnWindow(type: string, details: Readonly<Record<string, unknown>> = {}): void {
  page.surface.fire(type, details);
}

export function markedControls(mark: string, look: ElementLook): ReadonlyArray<FakeElement> {
  return controlsLike(look).filter(({ classList }) => classList.contains(mark));
}

export function pageRoot(): ControlElement {
  return page.root;
}

export function pointAt(element: FakeElement | null): void {
  page.pointed = element;
}

export function press(look: ElementLook): void {
  controlLike(look).fire('click');
}

export function pressPageKey(key: string): void {
  page.body.fire('keydown', { key });
}

export function showControlsPage(look: ControlsPageLook = {}): void {
  stubFrames();
  buildPage(look.markup ?? SAMPLE_MARKUP);
  const globals = {
    CSS: { escape: (text: string): string => text },
    CSSStyleSheet: FakeStyleSheet,
    Element: FakeElement,
    HTMLElement: FakeElement,
    Image: FakePhoto,
    IntersectionObserver: FakeAppearanceObserver,
    MutationObserver: FakeMutationObserver,
    Node: FakeElement,
    Option: FakeOption,
    Path2D: FakePath,
    ResizeObserver: FakeResizeObserver,
    SVGElement: vectorKind,
    SVGSVGElement: kindOf('svg'),
    addEventListener: (type: string, listener: FakeListener, options?: ListenerOptions): void =>
      page.surface.addEventListener(type, listener, options),
    devicePixelRatio: 2,
    dispatchEvent: (event: Event): void => page.surface.dispatchEvent(event),
    document: fakeDocument(),
    getComputedStyle: ({ style, tag }: FakeElement): object => ({
      ...style,
      fontSize: tag === 'html' ? (style.fontSize ?? '16px') : '30px',
      getPropertyValue: (name: string): string => name,
    }),
    innerHeight: 600,
    innerWidth: 1000,
    localStorage: fakeStorage(look.stored ?? {}),
    matchMedia: (query: string): object => ({
      addEventListener: (type: string, listener: () => void): void =>
        page.surface.addEventListener(`${type} ${query}`, listener),
      matches: isQueryMatch(query, look),
      removeEventListener: (): void => {},
    }),
    scrollTo: vi.fn<() => void>(),
    scrollY: 40,
    visualViewport: look.hasVisualViewport === false ? null : page.screen,
    window: globalThis,
    ...fieldKinds(),
  };
  for (const [name, value] of Object.entries(globals)) {
    vi.stubGlobal(name, value);
  }
  vi.useFakeTimers({ now: new Date(START_TIME), toFake: [...fakedTimers] });
}

function buildPage(markup: string): void {
  ControlElement.create = newElement;
  page.pointed = null;
  page.body = new ControlElement('body');
  page.root = new ControlElement('html');
  page.screen = new ControlElement('screen');
  page.surface = new ControlElement('window');
  page.surface.append(page.root);
  page.root.append(page.body);
  page.body.innerHTML = markup;
  FakeElement.focused = null;
}

function fakeDocument(): object {
  const { body, root } = page;
  return {
    get activeElement(): FakeElement | null {
      return FakeElement.focused;
    },
    addEventListener: (type: string, listener: FakeListener, options?: ListenerOptions): void =>
      root.addEventListener(type, listener, options),
    adoptedStyleSheets: [],
    body,
    createElement: (tag: string): FakeElement => newElement(tag),
    createElementNS: (_space: string, tag: string): FakeElement => newElement(tag),
    createTextNode: (text: string): FakeElement => {
      const node = newElement(TEXT_TAG);
      node.textContent = text;
      return node;
    },
    defaultView: globalThis,
    documentElement: root,
    elementFromPoint: (): FakeElement | null => page.pointed,
    fullscreenElement: null,
    nodeType: NodeKind.DOCUMENT,
    querySelector: (selector: string): FakeElement | null => root.firstMatch(selector),
    querySelectorAll: (selector: string): ReadonlyArray<FakeElement> => root.allMatches(selector),
    removeEventListener: (): void => {},
  };
}

function fakeStorage(stored: Readonly<Record<string, string>>): object {
  const texts = new Map(Object.entries(stored));
  return {
    getItem: (key: string): string | null => texts.get(key) ?? null,
    removeItem: (key: string): void => {
      texts.delete(key);
    },
    setItem: (key: string, text: string): void => {
      texts.set(key, text);
    },
  };
}

function fieldKinds(): Readonly<Record<string, object>> {
  return {
    HTMLAnchorElement: kindOf('a'),
    HTMLButtonElement: kindOf('button'),
    HTMLCanvasElement: FakeCanvas,
    HTMLFormElement: kindOf('form'),
    HTMLIFrameElement: kindOf('iframe'),
    HTMLImageElement: kindOf('img'),
    HTMLInputElement: kindOf('input'),
    HTMLScriptElement: kindOf('script'),
    HTMLSelectElement: kindOf('select'),
    HTMLTextAreaElement: kindOf('textarea'),
  };
}

function isQueryMatch(query: string, look: ControlsPageLook): boolean {
  switch (query) {
    case APP_QUERY:
      return look.isInstalled === true;
    case MOTION_QUERY:
      return look.isMotionReduced !== true;
    case PHONE_QUERY:
      return look.isPhone === true;
  }
  return look.isDark === true;
}

function kindOf(...tags: ReadonlyArray<string>): object {
  return {
    [Symbol.hasInstance]: (element: unknown): boolean =>
      element instanceof FakeElement && tags.includes(element.tag),
  };
}

function stubFrames(): void {
  vi.stubGlobal('requestAnimationFrame', vi.fn<() => number>());
  vi.stubGlobal('cancelAnimationFrame', vi.fn<() => void>());
  vi.useRealTimers();
}

export type ControlsPageLook = {
  hasVisualViewport?: boolean;
  isDark?: boolean;
  isInstalled?: boolean;
  isMotionReduced?: boolean;
  isPhone?: boolean;
  markup?: string;
  stored?: Readonly<Record<string, string>>;
};

type SamplePage = {
  body: ControlElement;
  pointed: FakeElement | null;
  root: ControlElement;
  screen: ControlElement;
  surface: ControlElement;
};

export type ScreenSize = { height: number; offsetTop: number };
