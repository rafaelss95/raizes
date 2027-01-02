import { getConfig } from '@testing-library/react';
import { onTestFinished, vi } from 'vitest';
import { startPageShell } from '#source/client/app/page-shell';
import { emptySlots, pageSlots } from '#source/client/app/page-slots';
import { leaveRoot } from '#source/client/app/react-root';
import { PageIsland } from '#source/client/features/page-shell/page-islands';
import { elementOf } from '#source/client/page/dom';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { SAMPLE_MARKUP } from '#tests/client/controls/fakes/sample-markup';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { FREE_MOTION_QUERY } from '#tests/client/support/motion-preference';

const islands: HTMLElement[] = [];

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
  leaveShell();
  document.body.innerHTML = SAMPLE_MARKUP;
  const layer = elementOf('windows', HTMLElement);
  onTestFinished(() => settled(() => leaveRoot(layer)));
  vi.stubGlobal('IntersectionObserver', FakeAppearanceObserver);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn<() => void>(),
    matches: query === FREE_MOTION_QUERY || (isSmallScreen && query.includes('width')),
    removeEventListener: vi.fn<() => void>(),
  }));
  pageSlots.change(emptySlots());
  settledAtOnce(startPageShell);
  islands.push(...Object.values(PageIsland).map((name) => elementOf(name, HTMLElement)));
  onTestFinished(leaveShell);
}

function leaveShell(): void {
  for (const island of islands.splice(0)) {
    settledAtOnce(() => leaveRoot(island));
  }
}

type ScreenPage = { isSmallScreen?: boolean };
