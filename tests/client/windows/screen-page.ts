import { getConfig } from '@testing-library/react';
import { vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { elementOf } from '#source/client/page/dom';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';

const REDUCED_QUERY = '(prefers-reduced-motion)';
const shown: ShownPage = { windows: document.body };

export async function settled(action: () => void): Promise<void> {
  settledAtOnce(action);
  await getConfig().asyncWrapper(() => Promise.resolve());
}

export function settledAtOnce(action: () => void): void {
  getConfig().eventWrapper(action);
}

export function showScreenPage({ isSmallScreen = false }: ScreenPage = {}): void {
  settledAtOnce(() => leaveRoot(shown.windows));
  document.body.innerHTML = SAMPLE_MARKUP;
  shown.windows = elementOf('windows', HTMLElement);
  vi.stubGlobal('IntersectionObserver', FakeAppearanceObserver);
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: isSmallScreen && query.includes('width') && query !== REDUCED_QUERY,
    removeEventListener: vi.fn<() => void>(),
  }));
}

type ScreenPage = { isSmallScreen?: boolean };

type ShownPage = { windows: Element };
