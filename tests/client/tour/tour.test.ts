import { expect, test, vi } from 'vitest';
import type { WholePage } from '#tests/client/app/fakes/whole-page';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState, ViewId } from '#source/client/app/view-state';
import { tourTexts } from '#source/client/texts/tour-texts';
import { TOUR_PATH } from '#source/infrastructure/wire-format';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

const FRAMES_IN_MILLISECONDS = 100;
const SETTLED_IN_MILLISECONDS = 3000;
const button = { bottom: 580, height: 40, left: 20, right: 120, top: 540, width: 100 };

function openSheetStep(): void {
  controlOf('tour-next').click();
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  controlOf('tour-next').click();
  controlOf('suggest-from-panel').bounds = button;
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
}

function openTourPage(look: Parameters<typeof openWholePage>[0] = {}): WholePage {
  const page = openWholePage(look);
  pageAction('openTour')();
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  return page;
}

function shownTitle(): string | null {
  return controlOf('tour').hidden ? null : controlOf('tour-title').textContent;
}

test('shows the visitor, a relative, and where to suggest', () => {
  const { request } = openTourPage({ isMotionReduced: true });
  expect(shownTitle()).toBe(tourTexts.own.title);
  controlOf('tour-next').click();
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  expect(shownTitle()).toBe(tourTexts.sheet.title);
  expect(viewState.selectedId).toBeNull();
  controlOf('tour-next').click();
  controlOf('suggest-from-panel').bounds = button;
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  expect(shownTitle()).toBe(tourTexts.suggest.title);
  expect(controlOf('person-panel').hidden).toBe(false);
  expect(controlOf('tour-light').style).toMatchObject({ left: '14px', width: '112px' });
  expect(controlOf('tour-skip').hidden).toBe(true);
  controlOf('tour-next').click();
  expect(shownTitle()).toBeNull();
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('notice-text').textContent).toBe(tourTexts.replay);
  expect(storedText(StorageKey.TOUR)).not.toBeNull();
  expect(request).toHaveBeenCalledWith(TOUR_PATH, { method: 'POST', redirect: 'manual' });
});

test('does what the lighted button says', () => {
  openTourPage();
  openSheetStep();
  controlOf('tour-light').click();
  expect(shownTitle()).toBeNull();
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('goes back one step when the back button closes the person', () => {
  const { history } = openTourPage();
  openSheetStep();
  expect(shownTitle()).toBe(tourTexts.suggest.title);
  history.go(-1);
  vi.advanceTimersByTime(SETTLED_IN_MILLISECONDS);
  expect(shownTitle()).toBe(tourTexts.sheet.title);
  history.go(-1);
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  expect(shownTitle()).toBeNull();
});

test('ends for a guest with the person open', () => {
  openTourPage({ family: { ...sceneFamily, isGuest: true } });
  controlOf('search-button').bounds = button;
  registerPageActions({ showMenu: vi.fn<() => void>() });
  controlOf('menu-button').click();
  expect(shownTitle()).toBe(tourTexts.sheet.title);
  expect(controlOf('tour-skip').hidden).toBe(true);
  controlOf('tour-light').click();
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  expect(shownTitle()).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(false);
});

test('starts at the search when the tree is not of the visitor', () => {
  openWholePage({ family: { ...sceneFamily, isGuest: true } });
  controlOf('search-button').bounds = button;
  pageAction('openTour')();
  expect(shownTitle()).toBe(tourTexts.search.title);
});

test('answers the keyboard and keeps it inside', () => {
  openTourPage();
  expect(document.activeElement).toBe(controlOf('tour-note'));
  pressPageKey('Enter');
  expect(shownTitle()).toBe(tourTexts.sheet.title);
  pressPageKey('Tab');
  expect(controlOf('tour-note').contains(controlOf('tour-skip'))).toBe(true);
  expect(document.activeElement).not.toBe(controlOf('tour-note'));
  pressPageKey('Escape');
  expect(shownTitle()).toBeNull();
});

test('goes to the tree from another view, and opens from the address', () => {
  openWholePage({ search: '?view=family&tour' });
  vi.advanceTimersByTime(FRAMES_IN_MILLISECONDS);
  expect(viewState.view).toBe(ViewId.CANOPY);
  expect(shownTitle()).toBe(tourTexts.own.title);
  controlOf('tour-skip').click();
  expect(shownTitle()).toBeNull();
});

test('waits for the opening film to end', async () => {
  openWholePage();
  pageAction('showOpening')(pageAction('openTour'));
  controlOf('opening-skip').click();
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
  expect(shownTitle()).toBeNull();
  controlOf('opening-enter').click();
  await vi.advanceTimersByTimeAsync(SETTLED_IN_MILLISECONDS);
  expect(controlOf('opening').hidden).toBe(true);
  expect(shownTitle()).toBe(tourTexts.own.title);
});
