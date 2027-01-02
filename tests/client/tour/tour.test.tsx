import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { StepMaker, TourStep } from '#source/client/tour/tour-steps';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { tourTexts } from '#source/client/texts/tour-texts';
import { startTour } from '#source/client/tour/tour';
import { pageButton } from '#tests/client/support/page-button';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';

const shown = vi.hoisted<ShownTarget>(() => ({ target: null }));

vi.mock(import('#source/client/tour/tour-steps'), () => ({
  tourSteps: (): ReadonlyArray<StepMaker> => [
    (): TourStep => ({ next: 'Próximo', target: () => shown.target, text: 'Texto', title: 'Um' }),
  ],
}));

const actions = {
  focusRoot: vi.fn<() => void>(),
  renderPanel: vi.fn<() => void>(),
  showNotice: vi.fn<() => void>(),
  switchView: vi.fn<() => void>(),
  updateHighlight: vi.fn<() => void>(),
};

beforeEach(() => {
  Object.assign(Element.prototype, { scrollIntoView: vi.fn<() => void>() });
  showScreenPage();
  shown.target = document.createElement('div');
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response());
  registerPageActions(actions);
  viewState.view = ViewId.CANOPY;
  settledAtOnce(startTour);
});

afterEach(() => settled(() => closeWindow(WindowName.TOUR)));

function openTour(): void {
  settledAtOnce(() => pageAction('openTour')());
}

test('opens over the tree, and remembers that it was seen when it ends', async () => {
  pageButton().focus();
  openTour();
  expect(actions.focusRoot).toHaveBeenCalledOnce();
  expect(screen.getByRole('heading', { name: 'Um' })).toBeInTheDocument();
  expect(openWindows().has(WindowName.TOUR)).toBe(true);
  viewState.selectedId = 'someone';
  fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(openWindows().has(WindowName.TOUR)).toBe(false);
  expect(viewState.selectedId).toBeNull();
  expect(actions.showNotice).toHaveBeenCalledExactlyOnceWith(
    tourTexts.replay,
    expect.any(Function),
    tourTexts.understood,
  );
  expect(storedText(StorageKey.TOUR)).not.toBeNull();
  await waitFor(() => expect(pageButton()).toHaveFocus());
});

test('goes to the tree from another view', async () => {
  viewState.view = ViewId.FAMILY;
  openTour();
  expect(actions.switchView).toHaveBeenCalledExactlyOnceWith(ViewId.CANOPY, true);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

type ShownTarget = { target: Element | null };
