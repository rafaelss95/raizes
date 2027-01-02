import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { questionFor } from '#source/client/questions/questions';
import { startQuestions } from '#source/client/questions/questions-window';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { answered, showScreenPage } from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { questionFamily } from '#tests/support/question-family';

export const openHypothesisReview = vi.fn<(id: string, questionId?: string | null) => void>();
export const showToast = vi.fn<(text: string) => void>();

export async function ask(value = ''): Promise<void> {
  await answered(() => pageAction('openQuestions')(value));
}

export function bodyText(): string {
  return screen.getByRole('dialog').textContent;
}

export async function openAs(email: string, value = '', look: QuestionsLook = {}): Promise<void> {
  await prepare(look.family);
  serveWorker(email, look.store ?? memoryStore(), look.siteFiles);
  look.beforeStart?.();
  await answered(startQuestions);
  await ask(value);
}

export async function prepare(family = questionFamily()): Promise<void> {
  await answered(() => closeWindow(WindowName.QUESTIONS));
  showScreenPage();
  viewState.rootId = 'child';
  setFamily(family);
  registerPageActions({ openHypothesisReview, showToast });
}

export async function openQuestion(id: string): Promise<void> {
  const title = questionFor(id)?.title ?? '';
  await answered(() =>
    screen.getByRole('button', { name: (name) => name.startsWith(title) }).click(),
  );
}

export async function press(name: RegExp | string): Promise<void> {
  await answered(() => screen.getByRole('button', { name }).click());
}

type QuestionsLook = {
  beforeStart?: () => void;
  family?: Family;
  siteFiles?: Readonly<Record<string, string>>;
  store?: ReturnType<typeof memoryStore>;
};
