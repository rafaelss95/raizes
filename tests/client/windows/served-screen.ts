import { getConfig, screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { registerPageActions } from '#source/client/app/page-actions';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { settledAtOnce, showScreenPage } from '#tests/client/windows/screen-page';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleHypotheses } from '#tests/support/sample-hypotheses';

export const screenActions = {
  openDocument: vi.fn<(id: string) => void>(),
  openPerson: vi.fn<(id: string) => void>(),
  showNotice: vi.fn<(text: string, undo?: () => void) => void>(),
  showToast: vi.fn<(text: string) => void>(),
};

export async function answered(action: () => void): Promise<void> {
  settledAtOnce(action);
  await getConfig().asyncWrapper(settledAnswers);
}

export function buttonNamed(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

export function buttonsNamed(name: RegExp | string): ReadonlyArray<HTMLElement> {
  return screen.queryAllByRole('button', { name });
}

export function pressAndWait(name: string): Promise<void> {
  return answered(() => buttonNamed(name).click());
}

export function serveScreenPage(email: string, store: MemoryStore): void {
  showScreenPage();
  showAddress('/');
  setBuiltFamily({ ...sampleFamily, hypotheses: sampleHypotheses }, { entries: [], failure: null });
  serveWorker(email, store);
  for (const action of Object.values(screenActions)) {
    action.mockClear();
  }
  registerPageActions(screenActions);
}

export function windowText(): string {
  return screen.getByRole('dialog').textContent;
}
