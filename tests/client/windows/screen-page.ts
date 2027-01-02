import { getConfig } from '@testing-library/react';
import { onTestFinished, vi } from 'vitest';
import { leaveRoot } from '#source/client/app/react-root';
import { elementOf } from '#source/client/page/dom';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FREE_MOTION_QUERY } from '#tests/client/support/motion-preference';

export async function answered(action: () => void): Promise<void> {
  settledAtOnce(action);
  await getConfig().asyncWrapper(() => settledAnswers());
}

export async function settled(action: () => void): Promise<void> {
  settledAtOnce(action);
  await getConfig().asyncWrapper(() => Promise.resolve());
}

export function settledAtOnce(action: () => void): void {
  getConfig().eventWrapper(action);
}

export function showScreenPage({ isSmallScreen = false }: ScreenPage = {}): void {
  document.body.innerHTML = SAMPLE_MARKUP;
  const layer = elementOf('windows', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(layer)));
  vi.stubGlobal('IntersectionObserver', FakeAppearanceObserver);
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: query === FREE_MOTION_QUERY || (isSmallScreen && query.includes('width')),
    removeEventListener: vi.fn<() => void>(),
  }));
}

type ScreenPage = { isSmallScreen?: boolean };
