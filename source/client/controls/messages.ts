import type { NoticeUndo } from '#source/client/app/page-actions';
import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { Countdown } from '#source/client/controls/countdown';
import { changeMessages, messageState, newMessages } from '#source/client/controls/message-state';
import { elementOf } from '#source/client/page/dom';
import { apiTexts } from '#source/client/texts/api-texts';
import { noticeTexts } from '#source/client/texts/controls-texts';

const HINT_SEEN = 'seen';
const NOTICE_TIME_IN_MILLISECONDS = 2600;
const NOTICE_WITH_UNDO_TIME_IN_MILLISECONDS = 7000;
const TOAST_TIME_IN_MILLISECONDS = 4000;
const noticeCountdown = new Countdown();
const toastCountdown = new Countdown();

export function hideHint(): void {
  if (messageState.current().isHintShown) {
    changeMessages({ isHintShown: false });
    storeText(StorageKey.HINT, HINT_SEEN);
  }
}

export function hideToast(): void {
  toastCountdown.stop();
  changeMessages({ toast: { ...messageState.current().toast, isShown: false } });
}

export function showHint(): void {
  if (storedText(StorageKey.HINT) == null) {
    changeMessages({ isHintShown: true });
  }
}

export function showNotice(text: string, undo?: NoticeUndo, undoLabel = noticeTexts.undo): void {
  changeMessages({ notice: { isShown: true, text, undo: undo ?? null, undoLabel } });
  noticeCountdown.restart(
    hideNotice,
    undo == null ? NOTICE_TIME_IN_MILLISECONDS : NOTICE_WITH_UNDO_TIME_IN_MILLISECONDS,
  );
}

export function showSessionEnded(): void {
  showNotice(apiTexts.sessionEnded, reloadPage, apiTexts.signInAgain);
  noticeCountdown.stop();
}

export function showToast(text: string): void {
  changeMessages({ toast: { isShown: true, text } });
  toastCountdown.restart(hideToast, TOAST_TIME_IN_MILLISECONDS);
}

export function startMessages(): void {
  messageState.change(newMessages());
  elementOf('viewport', HTMLElement).addEventListener('pointerdown', hideHint);
}

export function undoFromNotice(): void {
  const { undo } = messageState.current().notice;
  hideNotice();
  undo?.();
}

function hideNotice(): void {
  changeMessages({ notice: { ...messageState.current().notice, isShown: false } });
}

function reloadPage(): void {
  location.reload();
}
