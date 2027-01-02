import { fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { WindowName } from '#source/client/app/open-windows';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { openWindows, watchWindows } from '#source/client/app/open-windows';
import { loadStartPerson } from '#source/client/app/start-person';
import { pageCopy } from '#source/client/texts/page-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { answerQuestion, leaveQuestion } from '#tests/client/windows/discard-answer';
import { answered, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';

export const VIEWER_NAME = 'Ana Clara do Bosque Lago';

export function buttonNamed(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

export async function choose(label: string, text: string): Promise<void> {
  await openList(screen.getByRole('combobox', { name: label }));
  await answered(() => pressOption(new RegExp(`^${text}`, 'u')));
}

export function discard(): Promise<void> {
  return answerQuestion(pageCopy.discard);
}

export function isOpen(name: WindowName): boolean {
  return openWindows().has(name);
}

export function press(name: string): Promise<void> {
  return answered(() => buttonNamed(name).click());
}

export function send(): Promise<void> {
  return press(pageCopy.sendSuggestion);
}

export async function showFormPage(start: () => void, visitor: FormVisitor = {}): Promise<void> {
  const { linkedPersonId = null, storedName = '' } = visitor;
  showScreenPage();
  leaveQuestion();
  watchWindows(vi.fn<() => void>());
  setBuiltFamily({ ...sampleFamily, hypotheses: sampleHypotheses }, { entries: [], failure: null });
  storeText(StorageKey.AUTHOR, storedName);
  loadStartPerson('localhost', linkedPersonId);
  await answered(start);
}

export function statusText(): string {
  return screen.getByRole('status', { name: '' }).textContent;
}

export function write(label: string, text: string): void {
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value: text } });
}

type FormVisitor = { linkedPersonId?: string; storedName?: string };
