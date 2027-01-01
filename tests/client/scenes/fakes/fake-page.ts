import { vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { registerPageActions } from '#source/client/app/page-actions';
import { MissingElementError } from '#source/errors/missing-element-error';
import { elementsLike } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';

const pageIds = [
  { id: 'document', parentId: '' },
  { id: 'journey', parentId: '' },
  { id: 'opening', parentId: '' },
  { id: 'person-panel', parentId: '' },
  { id: 'document-close', parentId: 'document' },
  { id: 'document-end', parentId: 'document' },
  { id: 'document-level', parentId: 'document' },
  { id: 'document-clue', parentId: 'document' },
  { id: 'document-link', parentId: 'document' },
  { id: 'document-location', parentId: 'document' },
  { id: 'document-next-sheet', parentId: 'document' },
  { id: 'document-compare', parentId: 'document' },
  { id: 'document-people', parentId: 'document' },
  { id: 'document-previous-sheet', parentId: 'document' },
  { id: 'document-sheet-place', parentId: 'document' },
  { id: 'document-sheets', parentId: 'document' },
  { id: 'document-skip', parentId: 'document' },
  { id: 'document-status', parentId: 'document' },
  { id: 'document-text', parentId: 'document' },
  { id: 'document-title', parentId: 'document' },
  { id: 'locked-note', parentId: 'document' },
  { id: 'reading-listen', parentId: 'document' },
  { id: 'reading-speeds', parentId: 'document' },
  { id: 'voice-help', parentId: 'document' },
  { id: 'voice-notice', parentId: 'document' },
  { id: 'journey-close', parentId: 'journey' },
  { id: 'journey-places', parentId: 'journey' },
  { id: 'journey-sentence', parentId: 'journey' },
  { id: 'journey-skip', parentId: 'journey' },
  { id: 'journey-text', parentId: 'journey' },
  { id: 'journey-title', parentId: 'journey' },
  { id: 'opening-caption', parentId: 'opening' },
  { id: 'opening-end', parentId: 'opening' },
  { id: 'opening-documents', parentId: 'opening' },
  { id: 'opening-enter', parentId: 'opening' },
  { id: 'opening-enter-hint', parentId: 'opening-enter' },
  { id: 'opening-enter-title', parentId: 'opening-enter' },
  { id: 'opening-extra', parentId: 'opening' },
  { id: 'opening-glow', parentId: 'opening' },
  { id: 'opening-mark', parentId: 'opening' },
  { id: 'opening-number', parentId: 'opening' },
  { id: 'opening-sentence', parentId: 'opening' },
  { id: 'opening-skip', parentId: 'opening' },
  { id: 'opening-stories', parentId: 'opening' },
  { id: 'document-modern', parentId: 'document-text' },
  { id: 'document-original', parentId: 'document-text' },
  { id: 'document-today', parentId: 'document-text' },
  { id: 'partial-note', parentId: 'document-text' },
  { id: 'summary-tools', parentId: 'document-text' },
  { id: 'text-heading', parentId: 'document-text' },
  { id: 'text-tabs', parentId: 'document-text' },
  { id: 'today-tools', parentId: 'document-text' },
  { id: 'transcription-heading', parentId: 'document-text' },
  { id: 'transcription-tools', parentId: 'document-text' },
  { id: 'voice-hint', parentId: 'document-text' },
] as const;
const START_TIME = '2026-03-04T12:00:00';
export const fakePage: SelectedPage = { selection: null };
const root = new FakeElement('html');

export async function passTime(milliseconds: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(milliseconds);
}

export function pageCanvas(id: string): FakeCanvas {
  const canvas = pageElement(id).firstMatch('canvas');
  if (!(canvas instanceof FakeCanvas)) {
    throw new MissingElementError(id);
  }
  return canvas;
}

export function pageElement(id: string): FakeElement {
  const [element] = pageElementsLike({ data: { element: id } });
  if (element == null) {
    throw new MissingElementError(id);
  }
  return element;
}

export function firePage(type: string): void {
  root.fire(type);
}

export function pageElementLike(look: ElementLook): FakeElement {
  const [element] = pageElementsLike(look);
  if (element == null) {
    throw new MissingElementError(JSON.stringify(look));
  }
  return element;
}

export function pageElementsLike(look: ElementLook): ReadonlyArray<FakeElement> {
  return elementsLike(look, root);
}

export function pressKey(key: string): void {
  root.fire('keydown', { key });
}

export function showFakePage({ isMotionReduced = false, width = 1000 }: FakePageLook = {}): void {
  fakePage.selection = null;
  registerPageActions({ markGlossary: vi.fn<PageActions['markGlossary']>() });
  fillPage(width);
  const globals = {
    CSS: { escape: (text: string): string => text },
    Element: FakeElement,
    HTMLAnchorElement: FakeElement,
    HTMLCanvasElement: FakeCanvas,
    HTMLElement: FakeElement,
    Image: FakeImage,
    Path2D: FakePath,
    ResizeObserver: FakeResizeObserver,
    devicePixelRatio: 2,
    document: fakeDocument(),
    getComputedStyle: (): object => ({ fontSize: '30px' }),
    innerHeight: 600,
    innerWidth: width,
    localStorage: { getItem: (): null => null, setItem: vi.fn<() => void>() },
    location: new URL('https://example.com/'),
    matchMedia: (): object => ({ matches: !isMotionReduced }),
  };
  for (const [name, value] of Object.entries(globals)) {
    vi.stubGlobal(name, value);
  }
  startClock();
}

function fakeDocument(): object {
  return {
    get activeElement(): FakeElement | null {
      return FakeElement.focused;
    },
    addEventListener: (type: string, listener: FakeListener): void =>
      root.addEventListener(type, listener),
    createElement: (tag: string): FakeElement =>
      tag === 'canvas' ? new FakeCanvas(tag) : new FakeElement(tag),
    getSelection: (): FakeSelection | null => fakePage.selection,
    querySelector: (selector: string): FakeElement | null => root.firstMatch(selector),
  };
}

function fillPage(width: number): void {
  root.reset();
  for (const { id, parentId } of pageIds) {
    const element = new FakeElement('div', new Map([['data-element', id]]));
    element.clientWidth = width;
    const [parent = root] = pageElementsLike({ data: { element: parentId } });
    parent.append(element);
  }
  for (const id of ['document', 'journey', 'opening']) {
    const canvas = new FakeCanvas('canvas');
    canvas.bounds = { ...canvas.bounds, bottom: 600, top: 0 };
    canvas.clientWidth = width;
    pageElement(id).append(canvas);
  }
}

function startClock(): void {
  vi.stubGlobal('requestAnimationFrame', vi.fn<() => number>());
  vi.stubGlobal('cancelAnimationFrame', vi.fn<() => void>());
  vi.useFakeTimers({
    now: new Date(START_TIME),
    toFake: [
      'cancelAnimationFrame',
      'clearTimeout',
      'Date',
      'performance',
      'requestAnimationFrame',
      'setTimeout',
    ],
  });
}

export type FakePageLook = { isMotionReduced?: boolean; width?: number };

type FakeSelection = {
  anchorNode: FakeElement | null;
  getRangeAt: (index: number) => SelectedRange;
  isCollapsed: boolean;
};

type SelectedPage = { selection: FakeSelection | null };

export type SelectedRange = { intersectsNode: (element: FakeElement) => boolean };
