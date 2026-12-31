import type { BackupsScreen } from '#source/client/backups/backups-markup';
import { loadRole } from '#source/client/access/access-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadCopies, makeCopy, restoreCopy } from '#source/client/backups/backups-client';
import {
  backupsHtml,
  BackupsWork,
  momentOf,
  restoredHtml,
} from '#source/client/backups/backups-markup';
import { ignoreFailure } from '#source/client/controls/elements';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import { loadingHtml, retryHtml } from '#source/client/suggestions/suggestions-markup';
import { backupsTexts, restoredText } from '#source/client/texts/backups-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const sheet = { element: 'backups-modal', name: WindowName.BACKUPS };
const screen: BackupsScreen = { askedName: null, copies: [], work: null };

export function startBackups(): void {
  registerPageActions({ openBackups });
  startSheet(sheet, openBackups);
  elementOf(sheet.element, HTMLElement).addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null && screen.work == null) {
      pressButton(button.dataset);
    }
  });
}

function ask(askedName: string | null): void {
  Object.assign(screen, { askedName });
  draw();
}

async function copyNow(): Promise<void> {
  startWork(BackupsWork.COPY);
  const { copies, failure } = await makeCopy();
  Object.assign(screen, { work: null, ...(failure == null && { copies }) });
  draw();
  pageAction('showToast')(failure ?? backupsTexts.copied);
}

function draw(): void {
  show(backupsHtml(screen));
}

async function load(): Promise<void> {
  const { failure: roleFailure, profile } = await loadRole();
  if (roleFailure == null && !isOwnerProfile(profile)) {
    closeSheet(sheet);
    return;
  }
  elementOf('backups-badge', HTMLElement).innerHTML = adminBadgeHtml(true);
  const { copies, failure } = await loadCopies();
  if (failure == null) {
    Object.assign(screen, { copies });
    draw();
  } else {
    show(retryHtml(failure));
  }
}

function openBackups(): void {
  showSheet(sheet);
  if (screen.work != null) {
    draw();
    return;
  }
  Object.assign(screen, { askedName: null });
  show(loadingHtml());
  load().catch(ignoreFailure);
}

function pressButton({
  cancel,
  confirm,
  copyNow: copies,
  reload,
  restore,
  retry,
}: DOMStringMap): void {
  if (copies != null) {
    copyNow().catch(ignoreFailure);
  } else if (restore != null) {
    ask(restore);
  } else if (cancel != null) {
    ask(null);
  } else if (confirm != null) {
    putBack().catch(ignoreFailure);
  } else if (reload != null) {
    location.reload();
  } else if (retry != null) {
    openBackups();
  }
}

async function putBack(): Promise<void> {
  const copy = screen.copies.find(({ name }) => name === screen.askedName);
  if (copy == null) {
    return;
  }
  startWork(BackupsWork.RESTORE);
  const { failure, remainingCount } = await restoreCopy(copy.name);
  Object.assign(screen, { work: null });
  if (failure == null) {
    const text = restoredText(momentOf(copy), remainingCount);
    show(restoredHtml(text));
  } else {
    draw();
    pageAction('showToast')(failure);
  }
}

function show(html: string): void {
  if (isSheetOpen(sheet)) {
    elementOf('backups-body', HTMLElement).innerHTML = html;
  }
}

function startWork(work: BackupsWork): void {
  Object.assign(screen, { work });
  draw();
}
