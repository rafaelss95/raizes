import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { HistoryLine, HistoryRow } from '#source/client/tree-changes/history-rows';
import { currentProfile } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { isKnownPerson } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { fullMomentText } from '#source/client/texts/moment-texts';
import {
  doneText,
  madeByText,
  treeChangesTexts,
  undoLabel,
} from '#source/client/texts/tree-changes-texts';
import { markTreeChange } from '#source/client/tree-changes/changes-client';
import { builtFamily, showSavedEntries } from '#source/client/tree-changes/changes-store';
import { historyRows } from '#source/client/tree-changes/history-rows';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

const work = { isBusy: false };

export async function changeStatus(id: string, isUndone: boolean): Promise<StatusAnswer> {
  if (work.isBusy) {
    return null;
  }
  work.isBusy = true;
  const { active, entries, failure } = await markTreeChange(id, isUndone);
  work.isBusy = false;
  if (entries == null) {
    pageAction('showToast')(failure);
    return null;
  }
  showSavedEntries(active);
  pageAction('showToast')(doneText(isUndone));
  return entries;
}

export function historyHtml(entries: ReadonlyArray<TreeEntry>, personId: string | null): string {
  const rows = historyRows(builtFamily(), entries, personId);
  return rows.length === 0
    ? emptyListHtml({
        drawing: EmptyDrawing.LETTER,
        hint: treeChangesTexts.emptyHint,
        title: treeChangesTexts.empty,
      })
    : `<ul class="history-rows">${rows.map((row) => rowHtml(row)).join('')}</ul>`;
}

function lineHtml({ after, before, label, text = '' }: HistoryLine): string {
  const title = label.length === 0 ? '' : `<p><b>${escapedHtml(label)}</b></p>`;
  const parts = [
    text,
    before.length === 0 ? '' : `${treeChangesTexts.before}: ${before}`,
    after.length === 0 ? '' : `${treeChangesTexts.after}: ${after}`,
  ].map((part) => (part.length === 0 ? '' : `<p>${escapedHtml(part)}</p>`));
  return `<li>${title}${parts.join('')}</li>`;
}

function rowHtml(row: HistoryRow): string {
  const { authorName, createdAt, id, isOwnStep, isUndone, lines, personId, suggestedBy, title } =
    row;
  const made = madeByText(authorName, fullMomentText(createdAt) ?? '', suggestedBy);
  const titleHtml = isKnownPerson(personId)
    ? `<button class="history-person history-title" data-open-person="${escapedHtml(personId)}" type="button">${escapedHtml(title)}</button>`
    : `<span class="history-title">${escapedHtml(title)}</span>`;
  const state = isUndone ? `<span class="history-undone">${treeChangesTexts.undone}</span>` : '';
  const list =
    lines.length === 0
      ? ''
      : `<ul class="history-lines">${lines.map((line) => lineHtml(line)).join('')}</ul>`;
  const text = isUndone ? treeChangesTexts.redo : treeChangesTexts.undo;
  const button =
    isOwnerProfile(currentProfile()) || isOwnStep
      ? `<button aria-label="${escapedHtml(undoLabel(isUndone, title))}" class="button" data-change="${escapedHtml(id)}" data-is-undone="${String(!isUndone)}" type="button">${text}</button>`
      : '';
  return `<li class="history-row"${isUndone ? ' data-undone' : ''}>${titleHtml}<small class="history-moment">${escapedHtml(made)}</small>${list}${state.length + button.length === 0 ? '' : `<div class="history-foot">${state}${button}</div>`}</li>`;
}

type StatusAnswer = ReadonlyArray<TreeEntry> | null;
