import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { rememberViewer } from '#source/client/app/start-person';
import { ViewId, viewState } from '#source/client/app/view-state';
import { ExportScreen } from '#source/client/export/export-screens';
import { setFamily } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import {
  closeOpening,
  openingPersonId,
  showOpening,
} from '#source/client/scenes/opening/opening-film';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import { filmTexts } from '#source/client/texts/film-texts';
import {
  ancestorCountText,
  historyHint,
  openingTexts,
  treeBeginningText,
} from '#source/client/texts/opening-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import {
  choose,
  onClose,
  openFilm,
  openingActions,
  openingWindow,
  prepareOpening,
  stageOfEnd,
} from '#tests/client/scenes/opening/opening-page';
import { passSeconds } from '#tests/client/support/drawn-frames';
import { MotionPreference } from '#tests/client/support/motion-preference';
import { pageButton } from '#tests/client/support/page-button';
import { drawnTexts, forgetDrawing } from '#tests/client/support/page-drawing';
import { settled, settledAtOnce } from '#tests/client/windows/screen-page';
import { repeatedAncestors } from '#tests/support/repeated-ancestors';
import { sceneFamily } from '#tests/support/scene-family';
import { writtenFamily } from '#tests/support/written-family';

vi.mock(import('motion/react'), async (importOriginal) => {
  const { useDrawnFrame } = await import('#tests/client/support/drawn-frames');
  return { ...(await importOriginal()), useAnimationFrame: useDrawnFrame };
});

vi.mock(import('#source/client/scenes/opening/opening-scene'), { spy: true });

const FILM_IN_SECONDS = 20;

beforeEach(() => prepareOpening(MotionPreference.FREE));

afterEach(() =>
  vi.waitUntil(async () => {
    await settled(() => closeOpening());
    return isClosed() && openingPersonId() == null;
  }),
);

function isClosed(): boolean {
  return onClose.mock.calls.length > 0;
}

test('tells the whole story and closes when the person enters', async () => {
  pageButton().focus();
  openFilm();
  expect(openingPersonId()).toBe('child');
  expect(openWindows().has(WindowName.OPENING)).toBe(true);
  expect(isScrollLocked()).toBe(false);
  expect(storedText(StorageKey.OPENING)).not.toBeNull();
  expect(screen.getByTitle(pageCopy.siteName)).toBeInTheDocument();
  passSeconds(5);
  expect(screen.getByText('Ana Clara')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByTestId('film-mark')).toBeNull());
  passSeconds(FILM_IN_SECONDS);
  expect(screen.getByText('4')).toBeInTheDocument();
  expect(screen.getByText(ancestorCountText(4, 'Ana Clara'))).toBeInTheDocument();
  expect(stageOfEnd()).toBe('ready');
  expect(drawnTexts()).toContain('Beto');
  await choose(new RegExp(openingTexts.enter, 'u'));
  await waitFor(() => expect(openingPersonId()).toBeNull());
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(openingActions.enterView).toHaveBeenCalledOnce();
  expect(openWindows().has(WindowName.OPENING)).toBe(false);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(pageButton()).toHaveFocus();
});

test('draws the whole mark before it measures the film', () => {
  openFilm();
  passSeconds(3.2);
  expect(screen.getByTestId('film-mark')).toBeInTheDocument();
  expect(buildOpeningScene).not.toHaveBeenCalled();
  expect(stageOfEnd()).toBeNull();
  passSeconds(0.2);
  expect(screen.getByTestId('film-mark')).toBeInTheDocument();
  expect(buildOpeningScene).toHaveBeenCalledOnce();
});

test('takes the person to the tree from another view', async () => {
  viewState.view = ViewId.FAN;
  openFilm();
  await choose(filmTexts.skip);
  await choose(new RegExp(openingTexts.enter, 'u'));
  await waitFor(() => expect(openingActions.switchView).toHaveBeenCalledWith(ViewId.CANOPY, true));
});

test('stops at the paths with the key and closes once', async () => {
  openFilm();
  fireEvent.keyDown(openingWindow(), { key: 'Enter' });
  expect(stageOfEnd()).toBeNull();
  fireEvent.keyDown(openingWindow(), { key: 'Escape' });
  expect(stageOfEnd()).toBe('ready');
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(openingWindow(), { key: 'Escape' });
  settledAtOnce(() => closeOpening());
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  await waitFor(() => expect(openingPersonId()).toBeNull());
  settledAtOnce(() => closeOpening());
  expect(openingActions.enterView).toHaveBeenCalledOnce();
});

test.each([0.3, 4, 9])('skips the film to its end after %d seconds', async (time) => {
  openFilm();
  passSeconds(time);
  await choose(filmTexts.skip);
  expect(stageOfEnd()).toBe('ready');
  expect(screen.getByText('4')).toBeInTheDocument();
  expect(openingWindow()).toHaveFocus();
  await waitFor(() => expect(screen.queryByTestId('film-mark')).toBeNull());
  expect(screen.queryByRole('button', { name: filmTexts.skip })).toBeNull();
  expect(onClose).not.toHaveBeenCalled();
});

test('saves the picture from the end', async () => {
  openFilm();
  expect(screen.queryByRole('button', { name: pageCopy.saveImage })).toBeNull();
  await choose(filmTexts.skip);
  await choose(pageCopy.saveImage);
  expect(openingActions.openExport).toHaveBeenCalledExactlyOnceWith(ExportScreen.IMAGE);
});

test('shows the end of a tree of many generations', async () => {
  setFamily(repeatedAncestors(9));
  openFilm();
  await choose(filmTexts.skip);
  expect(stageOfEnd()).toBe('ready');
  expect(drawnTexts()).toContain('Ana');
});

test('greets the viewer and names the nearest people', async () => {
  rememberViewer('child');
  openFilm();
  await choose(filmTexts.skip);
  const group = await screen.findByRole('group', { name: openingTexts.whereToStart });
  const paths = within(group);
  const [first] = await paths.findAllByRole('button');
  expect(first).toHaveTextContent(`${openingTexts.enterOwn}${openingTexts.nearestOwn}`);
});

test('surrounds a person without known parents with light', () => {
  setFamily({ ...sceneFamily, startPersonId: 'grandfather' });
  openFilm();
  passSeconds(FILM_IN_SECONDS);
  expect(stageOfEnd()).toBe('ready');
  expect(screen.queryByText('4')).toBeNull();
  const beginning = treeBeginningText(firstName('grandfather'));
  expect(screen.getByText(beginning)).toBeInTheDocument();
});

test('draws again when the page changes its size', async () => {
  openFilm();
  await choose(filmTexts.skip);
  forgetDrawing();
  fireEvent(openingWindow(), new Event('resize'));
  passSeconds(1);
  expect(drawnTexts()).toContain('Beto');
  expect(screen.getByText('4')).toBeInTheDocument();
});

test('stays open when it opens again while it closes', async () => {
  openFilm();
  settledAtOnce(() => closeOpening());
  settledAtOnce(() => showOpening(onClose));
  passSeconds(0);
  passSeconds(1);
  await expect(vi.waitUntil(isClosed, { timeout: 400 })).rejects.toBeInstanceOf(Error);
  expect(openingPersonId()).toBe('child');
  expect(openingWindow()).toBeInTheDocument();
  expect(screen.getByTestId('film-mark')).toBeInTheDocument();
});

test('offers the written names first when the family has them', async () => {
  setFamily(writtenFamily());
  rememberViewer('child');
  openFilm();
  await choose(filmTexts.skip);
  const group = await screen.findByRole('group', { name: openingTexts.whereToStart });
  const paths = await within(group).findAllByRole('button');
  const [first] = paths;
  expect(paths).toHaveLength(4);
  expect(first).toHaveTextContent(`${openingTexts.readOwnHistory}${historyHint(4)}`);
});
