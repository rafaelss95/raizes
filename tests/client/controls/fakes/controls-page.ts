import { vi } from 'vitest';
import type { ListenerOptions } from '#tests/client/controls/fakes/control-element';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { MissingElementError } from '#source/errors/missing-element-error';
import { ControlElement } from '#tests/client/controls/fakes/control-element';
import { FakeMutationObserver } from '#tests/client/controls/fakes/fake-mutation-observer';
import { FakeOption } from '#tests/client/controls/fakes/fake-option';
import { FakePhoto } from '#tests/client/controls/fakes/fake-photo';
import { fillFromMarkup, newElement } from '#tests/client/controls/fakes/page-markup';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const PHONE_QUERY = '(max-width: 720px)';
const START_TIME = '2026-03-04T12:00:00';
const page: SamplePage = {
  body: new ControlElement('body'),
  root: new ControlElement('html'),
  screen: new ControlElement('screen'),
  surface: new ControlElement('window'),
};

export function controlOf(id: string): ControlElement {
  const element = controlMatching(`#${id}`);
  if (!(element instanceof ControlElement)) {
    throw new MissingElementError(id);
  }
  return element;
}

export function controlMatching(selector: string): FakeElement {
  const element = page.root.querySelector(selector);
  if (element == null) {
    throw new MissingElementError(selector);
  }
  return element;
}

export function controlsMatching(selector: string): ReadonlyArray<FakeElement> {
  return page.root.querySelectorAll(selector);
}

export function fireOnScreen(type: string, size: ScreenSize): void {
  Object.assign(page.screen, size);
  page.screen.fire(type);
}

export function fireOnWindow(type: string): void {
  page.surface.fire(type);
}

export function pageRoot(): ControlElement {
  return page.root;
}

export function pressPageKey(key: string): void {
  page.body.fire('keydown', { key });
}

export function showControlsPage(look: ControlsPageLook = {}): void {
  buildPage();
  const globals = {
    CSS: { escape: (text: string): string => text },
    Element: FakeElement,
    HTMLElement: FakeElement,
    Image: FakePhoto,
    MutationObserver: FakeMutationObserver,
    Node: FakeElement,
    Option: FakeOption,
    ResizeObserver: FakeResizeObserver,
    addEventListener: (type: string, listener: FakeListener, options?: ListenerOptions): void => {
      page.surface.addEventListener(type, listener, options);
    },
    cancelAnimationFrame: vi.fn<() => void>(),
    document: fakeDocument(),
    getComputedStyle: ({ style }: FakeElement): object => style,
    innerHeight: 600,
    innerWidth: 1000,
    localStorage: fakeStorage(look.stored ?? {}),
    matchMedia: (query: string): object => ({ matches: isQueryMatch(query, look) }),
    requestAnimationFrame: vi.fn<() => number>(),
    scrollTo: vi.fn<() => void>(),
    scrollY: 40,
    visualViewport: look.hasVisualViewport === false ? null : page.screen,
    ...fieldKinds(),
  };
  for (const [name, value] of Object.entries(globals)) {
    vi.stubGlobal(name, value);
  }
  vi.useFakeTimers({ now: new Date(START_TIME) });
}

function buildPage(): void {
  page.body = new ControlElement('body');
  page.root = new ControlElement('html');
  page.screen = new ControlElement('screen');
  page.surface = new ControlElement('window');
  page.root.append(page.body);
  fillFromMarkup(page.body, SAMPLE_MARKUP);
  FakeElement.focused = null;
}

function fakeDocument(): object {
  const { body, root } = page;
  return {
    get activeElement(): FakeElement | null {
      return FakeElement.focused;
    },
    addEventListener: (type: string, listener: FakeListener, options?: ListenerOptions): void => {
      root.addEventListener(type, listener, options);
    },
    body,
    createElement: (tag: string): FakeElement =>
      tag === 'canvas' ? new FakeCanvas(tag) : newElement(tag),
    documentElement: root,
    fullscreenElement: null,
    querySelector: (selector: string): FakeElement | null => root.querySelector(selector),
    querySelectorAll: (selector: string): ReadonlyArray<FakeElement> =>
      root.querySelectorAll(selector),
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
    HTMLButtonElement: kindOf('button'),
    HTMLFormElement: kindOf('form'),
    HTMLInputElement: kindOf('input'),
    HTMLSelectElement: kindOf('select'),
    HTMLTextAreaElement: kindOf('textarea'),
  };
}

function isQueryMatch(query: string, look: ControlsPageLook): boolean {
  switch (query) {
    case MOTION_QUERY:
      return look.isMotionReduced !== true;
    case PHONE_QUERY:
      return look.isPhone === true;
    default:
      return look.isDark === true;
  }
}

function kindOf(tag: string): object {
  return {
    [Symbol.hasInstance]: (element: unknown): boolean =>
      element instanceof FakeElement && element.tag === tag,
  };
}

export type ControlsPageLook = {
  hasVisualViewport?: boolean;
  isDark?: boolean;
  isMotionReduced?: boolean;
  isPhone?: boolean;
  stored?: Readonly<Record<string, string>>;
};

type SamplePage = {
  body: ControlElement;
  root: ControlElement;
  screen: ControlElement;
  surface: ControlElement;
};

export type ScreenSize = { height: number; offsetTop: number };
