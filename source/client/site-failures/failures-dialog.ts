import type { ListedFailure } from '#source/client/site-failures/failures-client';
import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import { loadFailures, removeFailure } from '#source/client/site-failures/failures-client';
import { failuresHtml } from '#source/client/site-failures/failures-markup';
import { loadingHtml, retryHtml } from '#source/client/suggestions/suggestions-markup';
import { agentFailureText, failuresTexts } from '#source/client/texts/failures-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const sheet = { element: 'failures-modal', name: WindowName.FAILURES };
const screen: FailuresScreen = { failures: [] };

export function startFailures(): void {
  registerPageActions({ openFailures });
  startSheet(sheet, openFailures);
  elementOf(sheet.element, HTMLElement).addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(button);
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('failures-body', HTMLElement);
}

async function copyDetails(id: string): Promise<void> {
  const copied = screen.failures.find((failure) => failure.id === id);
  if (copied == null) {
    return;
  }
  try {
    await navigator.clipboard.writeText(agentFailureText(copied));
    pageAction('showToast')(failuresTexts.copied);
  } catch {
    pageAction('showToast')(failuresTexts.copyFailed);
  }
}

function drawList(): void {
  if (isSheetOpen(sheet)) {
    bodyElement().innerHTML = failuresHtml(screen.failures, new Date());
  }
}

async function load(): Promise<void> {
  const [role, { failure, failures }] = await Promise.all([loadRole(), loadFailures()]);
  if (failure == null) {
    screen.failures = failures;
    drawList();
  } else if (role.failure == null && isOwnerProfile(role.profile)) {
    bodyElement().innerHTML = retryHtml(failure);
  } else {
    closeSheet(sheet);
  }
}

function openFailures(): void {
  showSheet(sheet);
  bodyElement().innerHTML = loadingHtml();
  load().catch(ignoreFailure);
}

function pressButton(button: HTMLButtonElement): void {
  const { copy, remove, retry } = button.dataset;
  if (copy != null) {
    copyDetails(copy).catch(ignoreFailure);
  } else if (remove != null) {
    button.toggleAttribute('disabled', true);
    takeOut(remove, button).catch(ignoreFailure);
  } else if (retry != null) {
    openFailures();
  }
}

async function takeOut(id: string, button: HTMLButtonElement): Promise<void> {
  const failure = await removeFailure(id);
  if (failure != null) {
    button.toggleAttribute('disabled', false);
    pageAction('showToast')(failure);
    return;
  }
  screen.failures = screen.failures.filter((listed) => listed.id !== id);
  drawList();
  pageAction('showToast')(failuresTexts.removed);
}

type FailuresScreen = { failures: ReadonlyArray<ListedFailure> };
