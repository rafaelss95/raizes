import type { LoadedAlerts } from '#source/client/tree-watch/alerts-client';
import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { retryHtml } from '#source/client/suggestions/suggestions-markup';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { loadTreeAlerts, saveSettledAlert } from '#source/client/tree-watch/alerts-client';
import { alertsHtml } from '#source/client/tree-watch/alerts-markup';
import { waitingHtml } from '#source/client/windows/loading';
import {
  closeSheet,
  isSheetOpen,
  listenToSheet,
  showSheet,
  startSheet,
} from '#source/client/windows/sheet';

const sheet = { element: 'alerts-modal', name: WindowName.ALERTS };
const work = { isBusy: false };

export function startAlerts(): void {
  registerPageActions({ openAlerts });
  startSheet(sheet, openAlerts);
  listenToSheet(sheet, pressButton, () => Promise.resolve());
}

function draw({ alerts, failure }: LoadedAlerts): void {
  if (isSheetOpen(sheet)) {
    elementOf('alerts-body', HTMLElement).innerHTML =
      alerts == null ? retryHtml(failure) : alertsHtml(alerts, new Date());
  }
}

async function load(): Promise<void> {
  const { failure, permissions } = await loadRole();
  if (failure == null && !permissions.canEdit) {
    closeSheet(sheet);
    return;
  }
  draw(await loadTreeAlerts());
}

function openAlerts(): void {
  showSheet(sheet);
  elementOf('alerts-body', HTMLElement).innerHTML = waitingHtml(loadingTexts.alerts);
  load().catch(ignoreFailure);
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { isSettled, openDocument, openPerson, retry, settle } = dataset;
  if (settle != null) {
    save(settle, isSettled === 'true').catch(ignoreFailure);
  } else if (openDocument != null) {
    pageAction('openDocument')(openDocument);
  } else if (openPerson != null) {
    closeSheet(sheet);
    pageAction('openPerson')(openPerson);
  } else if (retry != null) {
    openAlerts();
  }
}

async function save(id: string, isSettled: boolean): Promise<void> {
  if (work.isBusy) {
    return;
  }
  work.isBusy = true;
  const saved = await saveSettledAlert(id, isSettled);
  work.isBusy = false;
  if (saved.alerts == null) {
    pageAction('showToast')(saved.failure);
    return;
  }
  draw(saved);
  if (isSettled) {
    pageAction('showNotice')(treeWatchTexts.settled, () => {
      save(id, false).catch(ignoreFailure);
    });
  } else {
    pageAction('showToast')(treeWatchTexts.reopened);
  }
}
