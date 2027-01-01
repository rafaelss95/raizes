import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { startProgress } from '#source/client/progress/progress-window';
import { progressTexts } from '#source/client/texts/progress-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlLike,
  controlOf,
  controlsLike,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { questionFamily } from '#tests/support/question-family';

const GRANDPARENTS = 2;
const openPerson = vi.fn<(id: string) => void>();
const openQuestions = vi.fn<(id?: string) => void>();

function bodyText(): string {
  return controlOf('progress-body').textContent;
}

function openWith(family: Family, distance = ''): void {
  setFamily(family);
  pageAction('openProgress')(distance);
}

beforeEach(() => {
  viewState.rootId = 'child';
  showControlsPage();
  showAddress('');
  setFamily(questionFamily());
  startProgress();
  registerPageActions({ openPerson, openQuestions });
});

test('shows each generation and leads from a line that stops to its question', () => {
  openWith(questionFamily());
  expect(bodyText()).toContain(progressTexts.generation(1));
  expect(bodyText()).toContain(progressTexts.stops);
  controlLike({ data: { questionId: 'elder' } }).fire('click');
  expect(openQuestions).toHaveBeenCalledWith('elder');
  expect(controlOf('progress-modal').hidden).toBe(false);
});

test('leaves for the sheet of someone alive', () => {
  openWith(questionFamily());
  controlLike({ data: { personId: 'mother' } }).fire('click');
  expect(openPerson).toHaveBeenCalledWith('mother');
  expect(controlOf('progress-modal').hidden).toBe(true);
});

test('opens at the generation of the address', () => {
  openWith(questionFamily(), String(GRANDPARENTS));
  expect(openWindows().get(WindowName.PROGRESS)).toBe(String(GRANDPARENTS));
  expect(controlLike({ data: { chosen: 'true' } }).textContent).toContain(
    progressTexts.generation(GRANDPARENTS),
  );
});

test('says to a guest that the proof covers only who has died', () => {
  openWith({ ...questionFamily(), isGuest: true });
  expect(bodyText()).toContain(progressTexts.reserved);
  expect(bodyText()).toContain('Entre os falecidos');
  expect(controlsLike({ data: { personId: anyValue } })).toHaveLength(0);
});
