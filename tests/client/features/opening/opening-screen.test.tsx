import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeOpening, openingPersonId } from '#source/client/scenes/opening/opening-film';
import { openingTexts } from '#source/client/texts/opening-texts';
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

beforeEach(() => prepareOpening(MotionPreference.REDUCED));

afterEach(() => settled(() => closeOpening()));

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
