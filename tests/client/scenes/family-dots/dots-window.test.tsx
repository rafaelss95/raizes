import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { dotChapters } from '#source/client/scenes/family-dots/dot-chapters';
import { startDots } from '#source/client/scenes/family-dots/dots-window';
import { dotTexts, everyoneTitle } from '#source/client/texts/family-dots-texts';
import {
  drawing,
  drawnTexts,
  forgetDrawing,
  recordDrawing,
} from '#tests/client/support/page-drawing';
import { pressButton, showFilmPage } from '#tests/client/windows/film-page';
import { settled } from '#tests/client/windows/screen-page';
import {
  measureStage,
  pressMiddle,
  scrollStageTo,
  STAGE_HEIGHT_IN_PIXELS,
} from '#tests/client/windows/scroll-stage';
import { writtenFamily } from '#tests/support/written-family';

const openLives = vi.fn<() => void>();
const openPerson = vi.fn<(id: string) => void>();

beforeEach(async () => {
  vi.clearAllMocks();
  recordDrawing();
  showFilmPage(startDots);
  registerPageActions({ openLives, openPerson });
  measureStage(dotChapters('child').length);
  await settled(() => pageAction('openDots')());
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.DOTS));
  vi.restoreAllMocks();
});

test('draws one dot for each person and a ring around the pressed one', async () => {
  await settled(() => forgetDrawing());
  await pressMiddle();
  expect(drawing().filter(({ name }) => name === 'arc')).toHaveLength(
    writtenFamily().people.length + 1,
  );
});

test('joins the dots by side when the page scrolls', async () => {
  const { length } = writtenFamily().people;
  expect(screen.getByText(everyoneTitle(length))).toBeInTheDocument();
  await scrollStageTo(STAGE_HEIGHT_IN_PIXELS);
  expect(screen.getByText(dotTexts.sides)).toBeInTheDocument();
  expect(drawnTexts()).toContain(dotTexts.fatherSide);
});

test('goes ahead and back with the buttons', async () => {
  await pressButton(dotTexts.ahead);
  expect(screen.getByText(dotTexts.sides)).toBeInTheDocument();
  await pressButton(dotTexts.back);
  expect(screen.queryByText(dotTexts.sides)).toBeNull();
});

test('names the pressed dot and opens the person', async () => {
  await pressMiddle();
  await pressButton(dotTexts.person);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('child');
});

test('goes from the last chapter to the lives', async () => {
  const { length } = dotChapters('child');
  await scrollStageTo(STAGE_HEIGHT_IN_PIXELS * (length - 1));
  await pressButton(dotTexts.lives);
  expect(openLives).toHaveBeenCalledOnce();
});
