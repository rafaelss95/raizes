import { fireEvent, getConfig, screen } from '@testing-library/react';
import { onTestFinished, vi } from 'vitest';
import type { DocumentOpening } from '#source/client/app/page-actions';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { CanvasCall } from '#tests/client/scenes/fakes/fake-canvas';
import { pageAction } from '#source/client/app/page-actions';
import { noop } from '#source/client/design-system/noop';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-window';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const HEIGHT_IN_PIXELS = 600;
const USUAL_WIDTH_IN_PIXELS = 1000;
const LEAVING_TIME = 500;
const OPENING_TIME = 60;
const PIXEL_RATIO = 2;
const PLATFORM_STOP = 'disconnect';
export const scrollBy = vi.fn<(place: ScrollToOptions) => void>();
export const scrollTo = vi.fn<(place: ScrollToOptions) => void>();
const resized: ResizeWatch = { tell: noop };
const drawings = new WeakMap<HTMLCanvasElement, CanvasCall[]>();
export const reader = {
  get calls(): CanvasCall[] {
    return recordedCalls(reader.canvas);
  },
  get canvas(): HTMLCanvasElement {
    return screen.getByTestId<HTMLCanvasElement>('document-canvas');
  },
  get isFinished(): boolean {
    return reader.layer.classList.contains('finished');
  },
  get layer(): HTMLElement {
    return screen.getByTestId('reader');
  },
  get lines(): ReadonlyArray<HTMLElement> {
    return screen.queryAllByTestId('document-line');
  },
  get sheetPlace(): string {
    return screen.getByTestId('sheet-place').textContent;
  },
};

export async function openReader(
  familyDocument: FamilyDocument,
  opening: DocumentOpening = {},
  others: ReadonlyArray<FamilyDocument> = [],
): Promise<void> {
  setFamily({ ...sceneFamily, documents: [familyDocument, ...others] });
  settledAtOnce(startDocuments);
  settledAtOnce(() => pageAction('openDocument')(familyDocument.id, opening));
  await passTime(OPENING_TIME);
}

export function linesWith(mark: string): ReadonlyArray<number> {
  return reader.lines.flatMap(({ classList }, index) => (classList.contains(mark) ? [index] : []));
}

export async function passTime(milliseconds: number): Promise<void> {
  await getConfig().unstable_advanceTimersWrapper(() => vi.advanceTimersByTimeAsync(milliseconds));
}

export async function pressKey(key: string): Promise<void> {
  fireEvent.keyDown(document.body, { key });
  await passTime(LEAVING_TIME);
}

export function pressPart(part: string): void {
  fireEvent.click(screen.getByTestId(part));
}

export function recordedCalls(canvas: HTMLCanvasElement): CanvasCall[] {
  return drawings.get(canvas) ?? [];
}

export function resizeCanvas(width: number): void {
  showWidth(width);
  settledAtOnce(() => resized.tell());
}

export function showReaderPage({
  isMotionReduced = false,
  width = USUAL_WIDTH_IN_PIXELS,
}: ReaderPage = {}): void {
  showScreenPage();
  showAddress('/');
  scrollBy.mockClear();
  scrollTo.mockClear();
  Object.assign(Element.prototype, { scrollBy, scrollTo });
  Object.assign(HTMLCanvasElement.prototype, { getContext: contextOf });
  showWidth(width);
  vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT_IN_PIXELS);
  vi.spyOn(navigator, 'vendor', 'get').mockReturnValue('');
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('Path2D', FakePath);
  vi.stubGlobal('ResizeObserver', WatchedSize);
  vi.stubGlobal('devicePixelRatio', PIXEL_RATIO);
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: noop,
    matches: query.includes('no-preference') && !isMotionReduced,
    removeEventListener: noop,
  }));
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
}

function contextOf(this: HTMLCanvasElement): object {
  const calls = drawings.get(this) ?? [];
  drawings.set(this, calls);
  return recordingContext(calls);
}

function showWidth(width: number): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
}

class WatchedSize {
  constructor(tell: () => void) {
    resized.tell = tell;
  }

  [PLATFORM_STOP](): void {
    noop();
  }

  observe(): void {
    noop();
  }

  unobserve(): void {
    resized.tell = noop;
  }
}

type ReaderPage = { isMotionReduced?: boolean; width?: number };

type ResizeWatch = { tell: () => void };
