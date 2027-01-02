import { getConfig } from '@testing-library/react';
import { onTestFinished, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { elementOf } from '#source/client/page/dom';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';

const REDUCED_QUERY = '(prefers-reduced-motion)';

export async function settled(action: () => void): Promise<void> {
  settledAtOnce(action);
  await getConfig().asyncWrapper(() => Promise.resolve());
}

export function settledAtOnce(action: () => void): void {
  getConfig().eventWrapper(action);
}

export function showScreenPage({ isSmallScreen = false }: ScreenPage = {}): void {
  document.body.innerHTML = SAMPLE_MARKUP;
  const windows = elementOf('windows', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(windows)));
  Object.assign(Element.prototype, { scrollIntoView: vi.fn<() => void>() });
  Object.assign(Element.prototype, { scrollTo: scrollElementTo });
  vi.stubGlobal('visualViewport', null);
  vi.stubGlobal('IntersectionObserver', FakeAppearanceObserver);
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: isSmallScreen && query.includes('width') && query !== REDUCED_QUERY,
    removeEventListener: vi.fn<() => void>(),
  }));
}

function scrollElementTo(this: Element, left: number, top: number): void {
  this.scrollLeft = left;
  this.scrollTop = top;
}

type ScreenPage = { isSmallScreen?: boolean };
