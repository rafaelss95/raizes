import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { descendantDepths } from '#source/client/family/relatives';
import { startAbsence } from '#source/client/scenes/absence/absence-window';
import {
  absenceQuestion,
  absenceTexts,
  absentCountText,
  isOneText,
} from '#source/client/texts/absence-texts';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { pageButton } from '#tests/client/support/page-button';
import { pressButton, showFilmPage } from '#tests/client/windows/film-page';
import { settled } from '#tests/client/windows/screen-page';

const openReport = vi.fn<(value?: string) => void>();

async function open(id: string): Promise<void> {
  await settled(() => pageAction('openAbsence')(id));
}

beforeEach(() => {
  vi.clearAllMocks();
  showFilmPage(startAbsence);
  registerPageActions({ openReport });
});

afterEach(() => settled(() => closeWindow(WindowName.ABSENCE)));

test('puts out everyone who descends from the person and brings them back', async () => {
  const count = descendantDepths('father').size - 1;
  await open('father');
  expect(screen.getByRole('dialog', { name: absenceQuestion('Beto') })).toBeInTheDocument();
  await pressButton(absenceTexts.see);
  expect(screen.getByText(String(count))).toBeInTheDocument();
  expect(screen.getByText(absentCountText(count))).toBeInTheDocument();
  expect(screen.getByText(absenceTexts.youAreOne)).toBeInTheDocument();
  for (const generation of screen.getAllByTestId('absence-generation')) {
    expect(generation).toHaveAttribute('data-lost');
  }
  await pressButton(absenceTexts.who);
  expect(openReport).toHaveBeenCalledExactlyOnceWith('descendants,father');
  await pressButton(absenceTexts.bringBack);
  for (const generation of screen.getAllByTestId('absence-generation')) {
    expect(generation).not.toHaveAttribute('data-lost');
  }
});

test('puts out one generation at a time when motion is free', async () => {
  preferMotion(MotionPreference.FREE);
  await open('grandfather');
  await pressButton(absenceTexts.see);
  expect(screen.queryByRole('button', { name: absenceTexts.bringBack })).toBeNull();
  await expect(
    screen.findByRole('button', { name: absenceTexts.bringBack }),
  ).resolves.toBeVisible();
});

test('says who stays when the person is not an ancestor', async () => {
  setViewer('mother');
  await open('father');
  await pressButton(absenceTexts.see);
  expect(screen.getByText(absenceTexts.youStay)).toBeInTheDocument();
});

test('speaks of one person in the singular', () =>
  expect(isOneText('Ana', 1)).not.toBe(isOneText('Ana', descendantDepths('father').size)));

test('closes with the escape key and gives the focus back', async () => {
  pageButton().focus();
  await open('father');
  await settled(() => {
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(pageButton()).toHaveFocus());
});

test('does not open for someone who is alive', async () => {
  await open('child');
  expect(openWindows().has(WindowName.ABSENCE)).toBe(false);
});
