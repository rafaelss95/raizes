import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { elementOf } from '#source/client/page/dom';
import { progressHtml } from '#source/client/progress/progress-markup';
import { closeSheet, listenToSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'progress-modal', name: WindowName.PROGRESS };

export function startProgress(): void {
  registerPageActions({ openProgress });
  startSheet(sheet, openProgress);
  listenToSheet(sheet, pressButton, () => Promise.resolve());
}

function openProgress(distance = ''): void {
  const body = elementOf('progress-body', HTMLElement);
  body.innerHTML = progressHtml(numberOrNull(distance));
  showSheet(sheet, distance);
  body.querySelector('[data-chosen]')?.scrollIntoView({ block: 'center' });
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { personId, questionId } = dataset;
  if (questionId != null) {
    pageAction('openQuestions')(questionId);
  } else if (personId != null) {
    closeSheet(sheet);
    pageAction('openPerson')(personId);
  }
}
