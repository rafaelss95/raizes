import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { waitingHtml } from '#source/client/dialogs/loading';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { loadTreeHistory } from '#source/client/tree-changes/changes-client';
import { changeStatus, historyHtml } from '#source/client/tree-changes/history-list';

const sheet = { element: 'history-modal', name: WindowName.HISTORY };

export function startHistory(): void {
  registerPageActions({ openHistory });
  startSheet(sheet, openHistory);
  elementOf(sheet.element, HTMLElement).addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(button.dataset);
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('history-body', HTMLElement);
}

async function load(): Promise<void> {
  const { failure: roleFailure, permissions } = await loadRole();
  if (roleFailure == null && !permissions.canSeeHistory) {
    closeSheet(sheet);
    return;
  }
  const { entries, failure } = await loadTreeHistory();
  if (isSheetOpen(sheet)) {
    bodyElement().innerHTML = entries == null ? retryHtml(failure) : historyHtml(entries, null);
  }
}

function openHistory(): void {
  showSheet(sheet);
  bodyElement().innerHTML = waitingHtml(loadingTexts.history);
  load().catch(ignoreFailure);
}

async function press(id: string, isUndone: boolean): Promise<void> {
  const entries = await changeStatus(id, isUndone);
  if (entries != null && isSheetOpen(sheet)) {
    bodyElement().innerHTML = historyHtml(entries, null);
  }
}

function pressButton({ change, isUndone, openPerson, retry }: DOMStringMap): void {
  if (change != null) {
    press(change, isUndone === 'true').catch(ignoreFailure);
  } else if (openPerson != null) {
    closeSheet(sheet);
    pageAction('openPerson')(openPerson);
  } else if (retry != null) {
    openHistory();
  }
}
