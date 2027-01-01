import type { NoticeUndo } from '#source/client/app/page-actions';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { Countdown } from '#source/client/controls/countdown';
import { elementOf } from '#source/client/page/dom';
import { apiTexts } from '#source/client/texts/api-texts';
import { noticeTexts } from '#source/client/texts/controls-texts';

const HINT_SEEN = 'seen';
const NOTICE_TIME_IN_MILLISECONDS = 2600;
const NOTICE_WITH_UNDO_TIME_IN_MILLISECONDS = 7000;
const TOAST_LEAVE_TIME_IN_MILLISECONDS = 260;
const TOAST_TIME_IN_MILLISECONDS = 4000;
const VISIBLE_CLASS = 'visible';
const noticeCountdown = new Countdown();
const toastCountdown = new Countdown();
let undoAction: NoticeUndo | null = null;

export function hideHint(): void {
  const hint = elementOf('hint', HTMLElement);
  if (hint.classList.contains(VISIBLE_CLASS)) {
    hint.classList.remove(VISIBLE_CLASS);
    storeText(StorageKey.HINT, HINT_SEEN);
  }
}

export function showHint(): void {
  if (storedText(StorageKey.HINT) == null) {
    elementOf('hint', HTMLElement).classList.add(VISIBLE_CLASS);
  }
}

export function showNotice(text: string, undo?: NoticeUndo, undoLabel = noticeTexts.undo): void {
  undoAction = undo ?? null;
  elementOf('notice-text', HTMLElement).textContent = text;
  const undoButton = elementOf('notice-undo', HTMLElement);
  undoButton.hidden = undoAction == null;
  undoButton.textContent = undoLabel;
  elementOf('notice', HTMLElement).classList.add(VISIBLE_CLASS);
  noticeCountdown.restart(
    hideNotice,
    undoAction == null ? NOTICE_TIME_IN_MILLISECONDS : NOTICE_WITH_UNDO_TIME_IN_MILLISECONDS,
  );
}

export function showSessionEnded(): void {
  showNotice(apiTexts.sessionEnded, reloadPage, apiTexts.signInAgain);
  noticeCountdown.stop();
}

export function showToast(text: string): void {
  const toast = elementOf('toast', HTMLElement);
  toast.textContent = text;
  toast.hidden = false;
  requestAnimationFrame(() => {
    toast.classList.add(VISIBLE_CLASS);
  });
  toastCountdown.restart(hideToast, TOAST_TIME_IN_MILLISECONDS);
}

export function startHint(): void {
  elementOf('viewport', HTMLElement).addEventListener('pointerdown', hideHint);
}

export function startNotice(): void {
  elementOf('notice-undo', HTMLElement).addEventListener('click', () => {
    hideNotice();
    undoAction?.();
  });
}

export function startToast(): void {
  elementOf('toast', HTMLElement).addEventListener('click', hideToast);
}

function hideNotice(): void {
  elementOf('notice', HTMLElement).classList.remove(VISIBLE_CLASS);
}

function reloadPage(): void {
  location.reload();
}

function hideToast(): void {
  const toast = elementOf('toast', HTMLElement);
  toast.classList.remove(VISIBLE_CLASS);
  toastCountdown.restart(() => {
    toast.hidden = true;
  }, TOAST_LEAVE_TIME_IN_MILLISECONDS);
}
