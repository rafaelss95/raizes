import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import { startParts } from '#source/client/app/lazy-parts';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageParts } from '#source/client/app/page-parts';
import { ExportScreen } from '#source/client/export/export-screens';
import { startExport } from '#source/client/export/export-window';
import { closeOpening, openingPersonId } from '#source/client/scenes/opening/opening-film';
import { exportOptionTexts } from '#source/client/texts/export-window-texts';
import { openingTexts } from '#source/client/texts/opening-texts';
import { pageCopy } from '#source/client/texts/page-texts';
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

vi.mock(import('motion/react'), async (importOriginal) => {
  const { useDrawnFrame } = await import('#tests/client/support/drawn-frames');
  return {
    ...(await importOriginal()),
    useAnimationFrame: useDrawnFrame,
    useReducedMotion: (): boolean => true,
  };
});

function exportPartAfter(arrival: Promise<null>): LazyPart {
  const part = pageParts.find(({ windowName }) => windowName === WindowName.EXPORT);
  if (part == null) {
    throw new TypeError('The export window is not a part of the page.');
  }
  const load = async (): Promise<StartPart> => {
    await arrival;
    return part.load();
  };
  return { ...part, load };
}

beforeEach(() => prepareOpening(MotionPreference.REDUCED));

afterEach(() =>
  settled(() => {
    closeWindow(WindowName.EXPORT);
    closeOpening();
  }),
);

test('shows the end at once, still, and closes at once', async () => {
  pageButton().focus();
  openFilm();
  expect(screen.queryByTestId('film-mark')).toBeNull();
  await waitFor(() => expect(stageOfEnd()).toBe('ready'));
  expect(screen.getByText('4')).toBeInTheDocument();
  forgetDrawing();
  passSeconds(1);
  expect(drawnTexts()).toStrictEqual([]);
  fireEvent(openingWindow(), new Event('resize'));
  expect(drawnTexts()).toContain('Beto');
  await choose(new RegExp(openingTexts.enter, 'u'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(openingPersonId()).toBeNull();
  expect(openingActions.enterView).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
  expect(pageButton()).toHaveFocus();
});

test('leaves the tree as it was when the address closes it', () => {
  openFilm();
  settledAtOnce(() => closeOpening());
  expect(openingActions.enterView).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledOnce();
});

test('stays when Escape closes the window above it', async () => {
  settledAtOnce(startExport);
  openFilm();
  await waitFor(() => expect(stageOfEnd()).toBe('ready'));
  await settled(() => showWindow(WindowName.EXPORT, ''));
  const windowAbove = screen.getByRole('dialog', { name: pageCopy.exportTree });
  fireEvent.keyDown(windowAbove, { key: 'Escape' });
  await waitFor(() => expect(openWindows().has(WindowName.EXPORT)).toBe(false));
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(openingWindow(), { key: 'Escape' });
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

test('opens the picture when the tap comes before its window loads', async () => {
  const arrival = Promise.withResolvers<null>();
  startParts([exportPartAfter(arrival.promise)], vi.fn<() => void>());
  openFilm();
  await waitFor(() => expect(stageOfEnd()).toBe('ready'));
  await choose(pageCopy.saveImage);
  expect(openWindows().has(WindowName.EXPORT)).toBe(false);
  await settled(() => arrival.resolve(null));
  await waitFor(() => expect(openWindows().get(WindowName.EXPORT)).toBe(ExportScreen.IMAGE));
  const { name } = exportOptionTexts[ExportScreen.IMAGE];
  await expect(screen.findByRole('dialog', { name })).resolves.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
});
