import type { Matcher } from '@testing-library/react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, onTestFinished, vi } from 'vitest';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { startJourney } from '#source/client/scenes/journey/journey-window';
import { journeyTexts } from '#source/client/texts/journey-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { FakePath } from '#tests/client/scenes/fakes/fake-path';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { recordDrawing } from '#tests/client/support/page-drawing';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';

const MILLISECONDS_PER_SECOND = 1000;
const screenSize = { height: 600, width: 1000 };
export const journeyActions = {
  openPerson: vi.fn<(id: string) => void>(),
  openSuggestion: vi.fn<(id: string | null) => void>(),
};

export function canvas(): HTMLElement {
  return screen.getByTestId('journey-canvas');
}

export async function choosePlace(name: string): Promise<void> {
  await click(placeButton(name));
}

export async function click(element: Element): Promise<void> {
  await settled(() => {
    fireEvent.click(element);
  });
}

export async function journeyGone(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

export function holdTimers(): void {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['clearTimeout', 'setTimeout'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}

export function journeyWindow(): HTMLElement {
  return screen.getByRole('dialog', { name: pageCopy.journey });
}

export async function openJourney(
  rootId: string,
  preference = MotionPreference.FREE,
): Promise<void> {
  vi.clearAllMocks();
  showScreenPage();
  onTestFinished(() => settled(() => closeWindow(WindowName.JOURNEY)));
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('Path2D', FakePath);
  recordDrawing();
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(screenSize.height);
  resizeJourney(screenSize.width);
  preferMotion(preference);
  registerPageActions(journeyActions);
  viewState.rootId = rootId;
  settledAtOnce(startJourney);
  await settled(() => pageAction('openJourney')());
}

export function passTimers(seconds: number): void {
  settledAtOnce(() => {
    vi.advanceTimersByTime(seconds * MILLISECONDS_PER_SECOND);
  });
}

export function placeButton(name: Matcher): HTMLElement {
  const places = within(screen.getByTestId('journey-places'));
  return places.getByText(name);
}

export function resizeJourney(width: number): void {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
}

export async function skip(): Promise<void> {
  await click(skipButton());
}

export function skipButton(): HTMLElement {
  const name = new RegExp(`^(?:${journeyTexts.skip}|${journeyTexts.watchAgain})$`, 'u');
  return screen.getByRole('button', { name });
}

export function stage(): string | undefined {
  return screen.getByTestId('journey-places').dataset.stage;
}

export function title(): string {
  return screen.getByTestId('journey-title').textContent;
}
