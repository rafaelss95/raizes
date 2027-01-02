import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { startProgress } from '#source/client/progress/progress-window';
import { progressTexts } from '#source/client/texts/progress-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { questionFamily } from '#tests/support/question-family';
import { wideFamily } from '#tests/support/wide-family';

const GRANDPARENTS = 2;
const LINE_COUNT = 64;
const PAGE_LENGTH = 40;
const openPerson = vi.fn<(id: string) => void>();
const openQuestions = vi.fn<(id?: string) => void>();
const scrollIntoView = vi.fn<(options?: ScrollIntoViewOptions | boolean) => void>();

function bodyText(): string {
  return screen.getByRole('dialog').textContent;
}

async function openWith(family: Family, distance = ''): Promise<void> {
  setFamily(family);
  await settled(() => pageAction('openProgress')(distance));
}

async function pressStop(id: string): Promise<void> {
  const name = new RegExp(personOf(id).name, 'u');
  await settled(() => screen.getByRole('button', { name }).click());
}

beforeEach(async () => {
  vi.clearAllMocks();
  viewState.rootId = 'child';
  showScreenPage();
  showAddress('/');
  Element.prototype.scrollIntoView = scrollIntoView;
  setFamily(questionFamily());
  await settled(startProgress);
  registerPageActions({ openPerson, openQuestions });
});

afterEach(() => settled(() => closeWindow(WindowName.PROGRESS)));

test('shows each generation and leads from a line that stops to its question', async () => {
  await openWith(questionFamily());
  expect(bodyText()).toContain(progressTexts.generation(1));
  expect(bodyText()).toContain(progressTexts.stops);
  expect(scrollIntoView).not.toHaveBeenCalled();
  await pressStop('elder');
  expect(openQuestions).toHaveBeenCalledWith('elder');
  expect(openWindows().has(WindowName.PROGRESS)).toBe(true);
});

test('leaves for the sheet of someone alive', async () => {
  await openWith(questionFamily());
  await pressStop('mother');
  expect(openPerson).toHaveBeenCalledWith('mother');
  expect(openWindows().has(WindowName.PROGRESS)).toBe(false);
});

test('opens at the generation of the address', async () => {
  await openWith(questionFamily(), String(GRANDPARENTS));
  expect(openWindows().get(WindowName.PROGRESS)).toBe(String(GRANDPARENTS));
  const chosen = screen
    .getAllByTestId('meter-list-item')
    .filter((element) => Object.hasOwn(element.dataset, 'chosen'));
  expect(chosen.map((element) => within(element).getByText(/^Av/u).textContent)).toStrictEqual([
    progressTexts.generation(GRANDPARENTS),
  ]);
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
});

test('says to a guest that the proof covers only who has died', async () => {
  await openWith({ ...questionFamily(), isGuest: true });
  expect(bodyText()).toContain(progressTexts.reserved);
  expect(bodyText()).toContain(progressTexts.completeAmongDeceased(1).split(',').at(0));
  await pressStop('elder');
  expect(openPerson).not.toHaveBeenCalled();
});

test('draws the lines that stop as the reader gets close to them', async () => {
  viewState.rootId = 'line-1';
  await openWith(wideFamily);
  expect(screen.getAllByTestId('letter-row')).toHaveLength(PAGE_LENGTH);
  await settled(() => FakeAppearanceObserver.last()?.appear(true));
  expect(screen.getAllByTestId('letter-row')).toHaveLength(LINE_COUNT);
});
