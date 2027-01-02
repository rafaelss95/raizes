import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { CanvasCall } from '#tests/client/scenes/fakes/fake-canvas';
import type { MotionPreference } from '#tests/client/support/motion-preference';
import { registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { showOpening, startOpening } from '#source/client/scenes/opening/opening-film';
import { pageCopy } from '#source/client/texts/page-texts';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { passSeconds } from '#tests/client/support/drawn-frames';
import { preferMotion } from '#tests/client/support/motion-preference';
import { settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const calls: CanvasCall[] = [];
export const onClose = vi.fn<() => void>();
export const openingActions = {
  enterView: vi.fn<() => void>(),
  openExport: vi.fn<() => void>(),
  switchView: vi.fn<() => void>(),
};

export async function choose(name: RegExp | string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name }));
}

export function drawnTexts(): ReadonlyArray<string> {
  return calls.flatMap(({ name, text }) => (name === 'fillText' ? [text] : []));
}

export function forgetDrawing(): void {
  calls.length = 0;
}

export function openFilm(): void {
  settledAtOnce(() => showOpening(onClose));
  passSeconds(0);
}

export function openingWindow(): HTMLElement {
  return screen.getByRole('dialog', { name: pageCopy.opening });
}

export function prepareOpening(preference: MotionPreference): void {
  vi.clearAllMocks();
  forgetDrawing();
  setFamily(sceneFamily);
  setViewer(null);
  viewState.view = ViewId.CANOPY;
  showScreenPage();
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('Path2D', FakePath);
  Object.assign(HTMLCanvasElement.prototype, { getContext: () => recordingContext(calls) });
  preferMotion(preference);
  registerPageActions(openingActions);
  settledAtOnce(startOpening);
}

export function stageOfEnd(): string | null {
  return screen.queryByTestId('film-ending')?.dataset.stage ?? null;
}
