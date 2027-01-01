import type { EmptyList } from '#source/client/dialogs/empty-list';
import type { Person } from '#source/client/family/family-types';
import type {
  FamilySuggestion,
  SentFile,
  ShownEvent,
} from '#source/client/suggestions/suggestions-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { comparisonHtml } from '#source/client/corrections/correction-markup';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { documentText } from '#source/client/family/document-text';
import { family, findPerson, personOf } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { parentIds } from '#source/client/family/relatives';
import { fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { listedText } from '#source/client/texts/joined-text';
import { fullMomentText, shortMomentText } from '#source/client/texts/moment-texts';
import {
  eventText,
  fileCountText,
  openFileText,
  statusText,
  suggestionsTexts,
} from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { ATTACHMENTS_PATH, SuggestionStatus } from '#source/infrastructure/wire-format';

export enum SuggestionTab {
  RESOLVED = 'resolved',
  TO_REVIEW = 'to-review',
  WAITING = 'waiting',
}

export const BACK_ICON =
  '<svg aria-hidden="true" fill="none" height="20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="20"><path d="M15 5l-7 7 7 7"/></svg>';
export const CLIP_ICON =
  '<svg aria-hidden="true" class="clip-icon" fill="none" height="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="15"><path d="M20 11.500l-8.300 8.300a5 5 0 0 1-7-7l8.800-8.800a3.300 3.300 0 0 1 4.700 4.700l-8.800 8.700a1.600 1.600 0 0 1-2.300-2.300l8-8"/></svg>';
const NOTE_LENGTH = 1000;
const tabByStatus = {
  [SuggestionStatus.ADDED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.APPROVED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.PENDING]: SuggestionTab.TO_REVIEW,
  [SuggestionStatus.REFUSED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.REVIEWED]: SuggestionTab.RESOLVED,
  [SuggestionStatus.WAITING]: SuggestionTab.WAITING,
} satisfies Record<SuggestionStatus, SuggestionTab>;
const tabTexts = {
  [SuggestionTab.RESOLVED]: suggestionsTexts.tabResolved,
  [SuggestionTab.TO_REVIEW]: suggestionsTexts.tabToReview,
  [SuggestionTab.WAITING]: suggestionsTexts.tabWaiting,
} satisfies Record<SuggestionTab, string>;
const emptyLists = {
  [SuggestionTab.RESOLVED]: {
    drawing: EmptyDrawing.CHECK,
    hint: suggestionsTexts.noneResolvedHint,
    title: suggestionsTexts.noneResolved,
  },
  [SuggestionTab.TO_REVIEW]: {
    drawing: EmptyDrawing.LETTER,
    hint: suggestionsTexts.noneNewHint,
    title: suggestionsTexts.noneNew,
  },
  [SuggestionTab.WAITING]: {
    drawing: EmptyDrawing.QUESTION,
    hint: suggestionsTexts.noneWaitingHint,
    title: suggestionsTexts.noneWaiting,
  },
} satisfies Record<SuggestionTab, EmptyList>;
const ownEmptyList = {
  drawing: EmptyDrawing.LETTER,
  hint: suggestionsTexts.emptyOwnHint,
  title: suggestionsTexts.emptyOwn,
};
const shownTabs = [SuggestionTab.TO_REVIEW, SuggestionTab.WAITING, SuggestionTab.RESOLVED];

export function backTitleHtml(): string {
  return `<button class="suggestions-back" data-back type="button">${BACK_ICON}${suggestionsTexts.back}</button>`;
}

export function askedHtml({ recollectionId, subject }: FamilySuggestion): string {
  return recollectionId.length === 0
    ? ''
    : `<p class="suggestion-asked">${escapedHtml(subject)}</p>`;
}

export function detailHtml(suggestion: FamilySuggestion, isReviewer: boolean): string {
  const { actionText, authorName, createdAt, documentPart, events, files, message, status } =
    suggestion;
  const author = `<div class="suggestion-author">${avatarHtml(authorName)}<div><b>${escapedHtml(authorName)}</b><small class="suggestion-moment">${fullMomentText(createdAt) ?? ''}</small></div></div>`;
  const action =
    actionText == null ? '' : `<p class="suggestion-action">${escapedHtml(actionText)}</p>`;
  const sentFiles = files.map((file) => (isReviewer ? fileHtml(file) : fileNameHtml(file)));
  const conversation = events.map((event) => eventHtml(event));
  return [
    author,
    action,
    askedHtml(suggestion),
    documentPart == null ? `<p class="suggestion-text">${escapedHtml(message)}</p>` : '',
    files.length === 0 ? '' : sectionHtml(suggestionsTexts.files, sentFiles.join('')),
    events.length === 0
      ? ''
      : sectionHtml(
          suggestionsTexts.conversation,
          `<ol class="suggestion-events">${conversation.join('')}</ol>`,
        ),
    subjectHtml(suggestion),
    `<p class="suggestion-status" data-status="${status}">${statusText(status, isReviewer)}</p>`,
  ].join('');
}

export function listHtml(
  suggestions: ReadonlyArray<FamilySuggestion>,
  reviewedTab: SuggestionTab | null,
  now: Date,
): string {
  if (suggestions.length === 0) {
    return emptyListHtml(reviewedTab == null ? ownEmptyList : emptyLists[reviewedTab]);
  }
  const isReviewer = reviewedTab != null;
  const rows = suggestions.map((suggestion) => rowHtml(suggestion, isReviewer, now));
  return `<ul class="suggestion-rows">${rows.join('')}</ul>`;
}

export function loadingHtml(): string {
  return `<p class="sheet-message">${suggestionsTexts.loading}</p>`;
}

export function noteFormHtml({
  button,
  canCancel,
  example,
  hint,
  isDanger,
  label,
}: NoteForm): string {
  const cancel = canCancel
    ? `<button class="button" data-cancel type="button">${suggestionsTexts.cancel}</button>`
    : '';
  const tone = isDanger ? 'danger' : 'primary';
  const send = `<button class="button ${tone}" type="submit">${button}</button>`;
  return `<form class="sheet-foot" data-element="suggestion-note-form" novalidate><label class="field-label sheet-label" for="suggestion-note">${label}</label><textarea aria-describedby="suggestion-note-hint" class="ui-textarea" data-element="suggestion-note" id="suggestion-note" maxlength="${String(NOTE_LENGTH)}" placeholder="${escapedHtml(example)}"></textarea><p aria-live="polite" class="hint" data-element="suggestion-note-hint" id="suggestion-note-hint">${hint}</p>${isDanger ? `${send}${cancel}` : `${cancel}${send}`}</form>`;
}

export function retryHtml(failure: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(failure)}</p><button class="button" data-retry type="button">${suggestionsTexts.retry}</button></div>`;
}

export function reviewActionsHtml({ hasSender, isOwn, status }: FamilySuggestion): string {
  const reopen = actionHtml(SuggestionStatus.PENDING, suggestionsTexts.reopen);
  const replyButton = `<button class="button" data-reply type="button">${suggestionsTexts.replyOwn}</button>`;
  const review = [
    hasSender ? '' : `<p class="hint">${suggestionsTexts.unknownSender}</p>`,
    actionHtml(SuggestionStatus.REFUSED, suggestionsTexts.refuse),
    hasSender ? actionHtml(SuggestionStatus.WAITING, suggestionsTexts.ask) : '',
    actionHtml(SuggestionStatus.APPROVED, suggestionsTexts.approve, true),
  ].join('');
  switch (status) {
    case SuggestionStatus.ADDED:
      return footHtml(reopen);
    case SuggestionStatus.APPROVED:
      return footHtml(
        `${reopen}${actionHtml(SuggestionStatus.ADDED, suggestionsTexts.added)}${actionHtml(SuggestionStatus.APPROVED, treeChangesTexts.add, true)}`,
      );
    case SuggestionStatus.PENDING:
      return footHtml(review);
    case SuggestionStatus.REFUSED:
    case SuggestionStatus.REVIEWED:
      return footHtml(reopen);
    case SuggestionStatus.WAITING:
      return footHtml(isOwn ? `${replyButton}${review}` : review);
  }
}

export function tabOf({ status }: FamilySuggestion): SuggestionTab {
  return tabByStatus[status];
}

export function tabsHtml(
  suggestions: ReadonlyArray<FamilySuggestion>,
  chosen: SuggestionTab,
): string {
  const buttons = shownTabs.map((tab) => {
    const count = suggestions.filter((suggestion) => tabOf(suggestion) === tab).length;
    return `<button aria-pressed="${String(tab === chosen)}" class="suggestion-tab" data-tab="${tab}" type="button">${tabTexts[tab]} ${String(count)}</button>`;
  });
  return `<div aria-label="${suggestionsTexts.tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function suggestButtonHtml(): string {
  return `<div class="sheet-foot"><button class="button primary" data-suggest type="button">${suggestionsTexts.suggest}</button></div>`;
}

export function titleHtml(isReviewer: boolean): string {
  const text = isReviewer ? suggestionsTexts.received : suggestionsTexts.sent;
  return `<h2 id="suggestions-title">${text}</h2>${isReviewer ? adminBadgeHtml() : ''}`;
}

function actionHtml(status: SuggestionStatus, text: string, isPrimary = false): string {
  return `<button class="button${isPrimary ? ' primary' : ''}" data-status-action="${status}" type="button">${text}</button>`;
}

function avatarHtml(name: string): string {
  return `<span aria-hidden="true" class="suggestion-avatar">${escapedHtml(initials(name))}</span>`;
}

function eventHtml({ createdAt, kind, message }: ShownEvent): string {
  const text =
    message.length === 0 ? '' : `<p class="suggestion-event-text">${escapedHtml(message)}</p>`;
  return `<li class="suggestion-event"><b>${eventText(kind)}</b> <time class="suggestion-event-time" datetime="${escapedHtml(createdAt)}">${fullMomentText(createdAt) ?? ''}</time>${text}</li>`;
}

function factLines(person: Person): ReadonlyArray<string> {
  const parents = parentIds(person.id).map((id) => personOf(id).name);
  const facts = [
    [suggestionsTexts.birth, person.birth ?? person.shortBirth],
    [suggestionsTexts.parents, listedText(parents)],
    [suggestionsTexts.marriage, person.marriage ?? ''],
    ...(person.isDeceased === true
      ? [[suggestionsTexts.death, person.death ?? person.shortDeath ?? '']]
      : []),
  ];
  return facts.map(([label = '', text = '']) =>
    detailLineHtml(label, escapedHtml(text.length === 0 ? suggestionsTexts.unknown : text)),
  );
}

export function fileHtml(file: SentFile): string {
  const { id, kind, name } = file;
  const address = `${ATTACHMENTS_PATH}/${encodeURIComponent(id)}`;
  const picture = isImageKind(kind)
    ? `<img alt="" class="suggestion-picture" loading="lazy" src="${address}" />`
    : '';
  return `<a aria-label="${escapedHtml(openFileText(name))}" class="suggestion-file" data-file="${escapedHtml(name)}" href="${address}">${picture}${fileNameHtml(file)}</a>`;
}

function fileNameHtml({ byteCount, name }: SentFile): string {
  const size = byteCount === 0 ? '' : `, ${fileSizeText(byteCount)}`;
  return `<span class="suggestion-clip">${CLIP_ICON}${escapedHtml(name)}${size}</span>`;
}

function footHtml(html: string): string {
  return `<div class="sheet-foot">${html}</div>`;
}

function rowHtml(suggestion: FamilySuggestion, isReviewer: boolean, now: Date): string {
  const { authorName, createdAt, files, id, message, status, subject } = suggestion;
  const clip =
    files.length === 0
      ? ''
      : `<span class="suggestion-clip">${CLIP_ICON}${fileCountText(files.length, files.length === 1)}</span>`;
  const isStatusShown = !isReviewer || status !== SuggestionStatus.PENDING;
  const state = isStatusShown
    ? `<span class="suggestion-status" data-status="${status}">${statusText(status, isReviewer)}</span>`
    : '';
  const [title, detail] = isReviewer ? [authorName, subject] : [subject, ''];
  return `<li class="suggestion-item"><button class="suggestion-row" data-suggestion="${escapedHtml(id)}" type="button">${avatarHtml(title)}<span><b class="suggestion-title">${escapedHtml(title)}</b>${detail.length === 0 ? '' : `<small class="suggestion-detail">${escapedHtml(detail)}</small>`}<span class="suggestion-extract">${escapedHtml(message)}</span>${clip}${state}</span><time class="suggestion-time" datetime="${escapedHtml(createdAt)}">${shortMomentText(createdAt, now) ?? ''}</time></button></li>`;
}

function sectionHtml(title: string, html: string): string {
  return `<section class="suggestion-section"><h3 class="suggestion-section-title">${title}</h3>${html}</section>`;
}

function subjectHtml(suggestion: FamilySuggestion): string {
  const { documentId, documentPart, message, personId, subject } = suggestion;
  const familyDocument = family().documents.find(({ id }) => id === documentId);
  if (documentPart != null) {
    const current = familyDocument == null ? '' : documentText(familyDocument, documentPart);
    return sectionHtml(escapedHtml(subject), comparisonHtml(current, message));
  }
  const person = findPerson(personId);
  if (person == null) {
    return sectionHtml(suggestionsTexts.subject, `<p>${escapedHtml(subject)}</p>`);
  }
  const lines = [
    detailLineHtml(suggestionsTexts.person, escapedHtml(person.name)),
    factLines(person),
  ];
  const button = `<button class="button" data-open-person="${escapedHtml(person.id)}" type="button">${suggestionsTexts.openPerson}</button>`;
  return sectionHtml(suggestionsTexts.current, `${lines.flat().join('')}${button}`);
}

export type NoteForm = {
  button: string;
  canCancel: boolean;
  example: string;
  hint: string;
  isDanger: boolean;
  label: string;
};
