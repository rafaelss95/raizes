import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { currentYear } from '#source/client/scenes/lives/life-spans';
import { startLives } from '#source/client/scenes/lives/lives-window';
import { livesTexts } from '#source/client/texts/lives-texts';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { recordDrawing } from '#tests/client/support/page-drawing';
import { pressButton, showFilmPage } from '#tests/client/windows/film-page';
import { settled } from '#tests/client/windows/screen-page';
import {
  measureStage,
  pressMiddle,
  scrollStageTo,
  STAGE_HEIGHT_IN_PIXELS,
} from '#tests/client/windows/scroll-stage';
import { changedPerson, writtenFamily } from '#tests/support/written-family';

const openPerson = vi.fn<(id: string) => void>();
const PAGE_COUNT = 5;

beforeEach(async () => {
  vi.clearAllMocks();
  recordDrawing();
  measureStage(PAGE_COUNT);
  showFilmPage(startLives);
  preferMotion(MotionPreference.FREE);
  setFamily(changedPerson(writtenFamily(), 'child', { birth: '1990', isDeceased: false }));
  setViewer('child');
  registerPageActions({ openPerson });
  await settled(() => pageAction('openLives')());
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.LIVES));
  vi.restoreAllMocks();
});

async function scrollToToday(): Promise<void> {
  await scrollStageTo(STAGE_HEIGHT_IN_PIXELS * (PAGE_COUNT - 1));
}

test('explains the lines and goes until today', async () => {
  expect(screen.getByText(livesTexts.explained)).toBeInTheDocument();
  await scrollToToday();
  const today = String(currentYear());
  expect(screen.getByText(today)).toBeInTheDocument();
  expect(screen.getByText(/vivem?\b/u)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: livesTexts.playAgain })).toBeInTheDocument();
});

test('names the pressed life and opens the person', async () => {
  await scrollToToday();
  await pressMiddle();
  await pressButton(livesTexts.person);
  expect(openPerson).toHaveBeenCalledOnce();
});

test('lets time pass and stops when asked', async () => {
  await pressButton(livesTexts.play);
  await pressButton(livesTexts.pause);
  expect(screen.getByRole('button', { name: livesTexts.play })).toBeInTheDocument();
});
