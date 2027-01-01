import type { StoredCopy } from '#source/infrastructure/backups/stored-copies';
import { escapedHtml } from '#source/client/page/dom';
import {
  backupsNoteText,
  backupsTexts,
  restoreLabel,
  restoreQuestion,
} from '#source/client/texts/backups-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { KEPT_MONTH_COUNT } from '#source/infrastructure/backups/copy-names';

export enum BackupsWork {
  COPY = 'copy',
  RESTORE = 'restore',
}

export function backupsHtml({ askedName, copies, work }: BackupsScreen): string {
  const isBusy = work != null;
  const rows = copies.map((copy) => rowHtml(copy, copy.name === askedName, work));
  const list =
    copies.length === 0
      ? emptyListHtml({
          drawing: EmptyDrawing.LEAF,
          hint: backupsTexts.emptyHint,
          title: backupsTexts.empty,
        })
      : `<ul class="history-rows">${rows.join('')}</ul>`;
  return `<p class="hint">${backupsNoteText(KEPT_MONTH_COUNT)}</p><div class="backups-head"><button class="button primary" data-copy-now${disabled(isBusy)} type="button">${buttonTexts(work).copyNow}</button></div>${list}`;
}

export function momentOf({ createdAt }: StoredCopy): string {
  return fullMomentText(createdAt) ?? '';
}

export function restoredHtml(text: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(text)}</p><button class="button primary" data-reload type="button">${backupsTexts.reload}</button></div>`;
}

function buttonTexts(work: BackupsWork | null): ButtonTexts {
  const { copying, copyNow, restore, restoring } = backupsTexts;
  switch (work) {
    case BackupsWork.COPY:
      return { copyNow: copying, restore };
    case BackupsWork.RESTORE:
      return { copyNow, restore: restoring };
    case null:
      return { copyNow, restore };
  }
}

function disabled(isBusy: boolean): string {
  return isBusy ? ' disabled' : '';
}

function questionHtml(copy: StoredCopy, work: BackupsWork | null): string {
  const state = disabled(work != null);
  return `<p>${escapedHtml(restoreQuestion(momentOf(copy)))}</p><div class="history-foot"><button class="button danger" data-confirm${state} type="button">${buttonTexts(work).restore}</button><button class="button" data-cancel${state} type="button">${backupsTexts.cancel}</button></div>`;
}

function rowHtml(copy: StoredCopy, isAsked: boolean, work: BackupsWork | null): string {
  const moment = momentOf(copy);
  const foot = isAsked
    ? questionHtml(copy, work)
    : `<div class="history-foot"><button aria-label="${escapedHtml(restoreLabel(moment))}" class="button" data-restore="${escapedHtml(copy.name)}"${disabled(work != null)} type="button">${backupsTexts.restore}</button></div>`;
  return `<li class="history-row"><span class="history-title">${escapedHtml(moment)}</span><small class="history-moment">${backupsTexts.kinds[copy.kind]}</small>${foot}</li>`;
}

export type BackupsScreen = {
  askedName: string | null;
  copies: ReadonlyArray<StoredCopy>;
  work: BackupsWork | null;
};

type ButtonTexts = { copyNow: string; restore: string };
