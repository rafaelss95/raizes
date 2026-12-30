import type { EmptyList } from '#source/client/dialogs/empty-list';
import type { ResearchBranch, ResearchFind } from '#source/client/research-panel/research-client';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { familySideColor } from '#source/client/family/family-side';
import { findPerson } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { momentOf } from '#source/client/research-panel/research-client';
import { BACK_ICON, CLIP_ICON, fileHtml } from '#source/client/suggestions/suggestions-markup';
import { fullMomentText } from '#source/client/texts/moment-texts';
import {
  botRequestText,
  missingText,
  researchTexts,
  searchText,
} from '#source/client/texts/research-texts';

export enum ResearchTab {
  PAUSED = 'paused',
  SENT = 'sent',
  TO_SEARCH = 'to-search',
}

const EXAMPLE_BOOK = 7;
const EXAMPLE_SHEET = 56;
const MAXIMUM_NOTE_LENGTH = 500;
const shownTabs = [ResearchTab.TO_SEARCH, ResearchTab.SENT, ResearchTab.PAUSED];
const tabTexts = {
  [ResearchTab.PAUSED]: researchTexts.tabPaused,
  [ResearchTab.SENT]: researchTexts.tabSent,
  [ResearchTab.TO_SEARCH]: researchTexts.tabToSearch,
} satisfies Record<ResearchTab, string>;
const SEARCH_ACTION = `<button class="button" data-tab="${ResearchTab.TO_SEARCH}" type="button">${researchTexts.seeSearches}</button>`;
const emptyLists = {
  [ResearchTab.PAUSED]: {
    action: SEARCH_ACTION,
    drawing: EmptyDrawing.LEAF,
    hint: researchTexts.nonePausedHint,
    title: researchTexts.nonePaused,
  },
  [ResearchTab.SENT]: {
    action: SEARCH_ACTION,
    drawing: EmptyDrawing.LETTER,
    hint: researchTexts.noneSentHint,
    title: researchTexts.noneSent,
  },
  [ResearchTab.TO_SEARCH]: {
    drawing: EmptyDrawing.LENS,
    hint: researchTexts.noneToSearchHint,
    title: researchTexts.noneToSearch,
  },
} satisfies Record<ResearchTab, EmptyList>;

export function branchActionsHtml(branch: ResearchBranch): string {
  const isSent = tabOfBranch(branch) === ResearchTab.SENT;
  const copy = branch.isWaiting
    ? ''
    : `<button class="button primary" data-copy type="button">${researchTexts.copy}</button>`;
  const text = isSent ? researchTexts.foundMore : researchTexts.found;
  return `<div class="sheet-foot">${copy}<button class="button" data-found type="button">${text}</button></div>`;
}

export function branchHtml(branch: ResearchBranch): string {
  const { finds, isWaiting, missing, probable, proven, reason, record, where } = branch;
  const facts = [
    factHtml('proven', researchTexts.proven, proven),
    factHtml('probable', researchTexts.probable, probable),
    factHtml('missing', researchTexts.missing, missing),
  ];
  const title = isWaiting ? researchTexts.situation : researchTexts.nextRecord;
  const request = isWaiting
    ? ''
    : sectionHtml(
        researchTexts.botTitle,
        `<p class="bot-request" data-element="bot-request">${escapedHtml(botRequestText(branch))}</p>`,
      );
  return [
    `<dl class="branch-facts">${facts.join('')}</dl>`,
    finds.length === 0 ? '' : findsHtml(branch),
    sectionHtml(
      title,
      `<div class="next-record"><b>${escapedHtml(record)}</b><p>${escapedHtml(where)}</p><p class="hint">${escapedHtml(reason)}</p></div>`,
    ),
    request,
  ].join('');
}

export function branchTitleHtml({ name }: ResearchBranch): string {
  return `<button aria-label="${researchTexts.back}" class="suggestions-back" data-back type="button">${BACK_ICON}${escapedHtml(name)}</button>`;
}

export function branchTabsHtml(
  branches: ReadonlyArray<ResearchBranch>,
  chosen: ResearchTab,
): string {
  const buttons = shownTabs.map((tab) => {
    const count = branches.filter((branch) => tabOfBranch(branch) === tab).length;
    return `<button aria-pressed="${String(tab === chosen)}" data-tab="${tab}" type="button">${tabTexts[tab]} ${String(count)}</button>`;
  });
  return `<div aria-label="${researchTexts.tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function branchesHtml(branches: ReadonlyArray<ResearchBranch>, chosen: ResearchTab): string {
  const rows = branches.flatMap((branch) =>
    tabOfBranch(branch) === chosen ? [rowHtml(branch, chosen)] : [],
  );
  return rows.length === 0
    ? emptyListHtml(emptyLists[chosen])
    : `<ul class="suggestion-rows">${rows.join('')}</ul>`;
}

export function findFormHtml(): string {
  return `<form class="sheet-foot" data-element="find-form" novalidate><label class="file-choice">${CLIP_ICON}<span data-element="find-file-names">${researchTexts.attach}</span><input accept="image/*,application/pdf" data-element="find-files" multiple type="file" /></label><label for="find-note">${researchTexts.noteLabel}</label><textarea aria-describedby="find-hint" class="ui-textarea" data-element="find-note" id="find-note" maxlength="${String(MAXIMUM_NOTE_LENGTH)}" placeholder="${researchTexts.noteExample(EXAMPLE_BOOK, EXAMPLE_SHEET)}"></textarea><p aria-live="polite" class="hint" data-element="find-hint" id="find-hint">${researchTexts.findHint}</p><button class="button" data-cancel type="button">${researchTexts.cancel}</button><button class="button primary" data-element="find-send" type="submit">${researchTexts.send}</button></form>`;
}

export function panelTitleHtml(): string {
  return `<h2>${researchTexts.title}</h2>`;
}

export function researchMessageHtml(text: string, canRetry: boolean): string {
  const retry = canRetry
    ? `<button class="button" data-retry type="button">${researchTexts.retry}</button>`
    : '';
  return `<div class="sheet-message"><p>${escapedHtml(text)}</p>${retry}</div>`;
}

export function tabOfBranch({ finds, isWaiting }: ResearchBranch): ResearchTab {
  if (finds.length > 0) {
    return ResearchTab.SENT;
  }
  return isWaiting ? ResearchTab.PAUSED : ResearchTab.TO_SEARCH;
}

function factHtml(kind: string, label: string, text: string): string {
  const shown = text.length === 0 ? researchTexts.nothingYet : text;
  return `<div data-fact="${kind}"><dt>${label}</dt><dd>${escapedHtml(shown)}</dd></div>`;
}

function findHtml({ createdAt, files, message }: ResearchFind): string {
  const text = message.length === 0 ? '' : `<p>${escapedHtml(message)}</p>`;
  return `<li><time datetime="${escapedHtml(createdAt)}">${fullMomentText(createdAt) ?? ''}</time>${text}${files.map((file) => fileHtml(file)).join('')}</li>`;
}

function findsHtml({ checkedAt, finds }: ResearchBranch): string {
  const isChecked = finds.every(({ createdAt }) => momentOf(createdAt) <= checkedAt);
  const steps = [
    stepHtml(true, researchTexts.saved, ''),
    stepHtml(isChecked, researchTexts.checked, researchTexts.checkedDetail),
    stepHtml(false, researchTexts.inTree, researchTexts.inTreeDetail),
  ];
  const sent = finds.map((find) => findHtml(find));
  return sectionHtml(
    researchTexts.sentTitle,
    `<ol class="find-steps">${steps.join('')}</ol><ul class="suggestion-events">${sent.join('')}</ul>`,
  );
}

function rowHtml(branch: ResearchBranch, tab: ResearchTab): string {
  const { id, missing, name, personId, record } = branch;
  const isPaused = tab === ResearchTab.PAUSED;
  const isSent = tab === ResearchTab.SENT;
  const status = isSent
    ? `<span class="suggestion-status">${researchTexts.waitingCheck}</span>`
    : '';
  const letters = initials(findPerson(personId)?.name ?? name);
  return `<li><button class="suggestion-row" data-branch-id="${escapedHtml(id)}" type="button"><span aria-hidden="true" class="branch-letters" style="--color:${familySideColor(personId)}">${escapedHtml(letters)}</span><span><b>${escapedHtml(name)}</b><small>${escapedHtml(missingText(missing))}</small><span class="suggestion-extract">${escapedHtml(isPaused ? record : searchText(record))}</span>${status}</span></button></li>`;
}

function sectionHtml(title: string, html: string): string {
  return `<section class="suggestion-section"><h3>${title}</h3>${html}</section>`;
}

function stepHtml(isDone: boolean, label: string, detail: string): string {
  const small = detail.length === 0 ? '' : `<small>${detail}</small>`;
  return `<li data-done="${String(isDone)}"><span>${label}${small}</span></li>`;
}
