import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { storeStartPerson } from '#source/client/app/start-person';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { guestFamily } from '#source/client/guest/guest-family';
import { startLineage } from '#source/client/scenes/lineage/lineage-window';
import {
  inkDescription,
  lineageLabel,
  lineageTexts,
  openPaperText,
  writtenCountText,
} from '#source/client/texts/lineage-texts';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { pageButton } from '#tests/client/support/page-button';
import { settled, settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { writtenFamily } from '#tests/support/written-family';

const NAME_COUNT = 4;
const openDocument = vi.fn<(id: string) => void>();
const openPerson = vi.fn<(id: string) => void>();

async function open(family: Family = writtenFamily()): Promise<void> {
  setFamily(family);
  await settled(() => pageAction('openLineage')());
}

async function press(name: string): Promise<void> {
  await settled(() => screen.getByRole('button', { name }).click());
}

beforeEach(() => {
  vi.clearAllMocks();
  showScreenPage();
  preferMotion(MotionPreference.REDUCED);
  registerPageActions({ openDocument, openPerson });
  settledAtOnce(startLineage);
  setFamily(writtenFamily());
  storeStartPerson('child');
  setViewer('child');
});

afterEach(() => settled(() => closeWindow(WindowName.LINEAGE)));

test('tells one name at a time and ends in the tree', async () => {
  await open();
  await waitFor(() =>
    expect(screen.getByRole('dialog', { name: lineageTexts.title })).toHaveFocus(),
  );
  expect(screen.getByText(writtenCountText(NAME_COUNT))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: lineageTexts.back })).toBeNull();
  await press(lineageTexts.begin);
  expect(screen.getByRole('img', { name: inkDescription('Beto Lago') })).toBeInTheDocument();
  expect(screen.getByText('The priest wrote father.')).toBeInTheDocument();
  await press(openPaperText('Sample book'));
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book', { personId: 'father' });
  await press(lineageTexts.continue);
  await press(lineageTexts.back);
  expect(screen.getByText('The priest wrote father.')).toBeInTheDocument();
  for (let count = 0; count < NAME_COUNT; count += 1) {
    await press(lineageTexts.continue);
  }
  expect(screen.getAllByRole('listitem')).toHaveLength(NAME_COUNT);
  await press(lineageTexts.inTree);
  await waitFor(() => expect(openWindows().has(WindowName.LINEAGE)).toBe(false));
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('grandmother');
});

test.each([
  {
    close: (): void => screen.getByRole('button', { name: lineageTexts.close }).click(),
    way: 'button',
  },
  {
    close: (): void => {
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    },
    way: 'key',
  },
])('closes with the $way and gives the focus back', async ({ close }) => {
  pageButton().focus();
  await open();
  await settled(close);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(pageButton()).toHaveFocus());
});

test('does not open without written names', async () => {
  await open(writtenFamily([]));
  expect(openWindows().has(WindowName.LINEAGE)).toBe(false);
});

test('tells a guest the story of the person they chose', async () => {
  setViewer(null);
  await open(guestFamily(writtenFamily()));
  expect(screen.getByRole('dialog', { name: lineageLabel('Ana Clara') })).toBeInTheDocument();
  await press(lineageTexts.begin);
  expect(screen.getByRole('img', { name: inkDescription('Beto Lago') })).toBeInTheDocument();
});
