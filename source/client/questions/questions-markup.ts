import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { Hypothesis } from '#source/client/family/family-types';
import type { Find } from '#source/client/questions/finds-client';
import type { Question } from '#source/client/questions/questions';
import type { ListSection } from '#source/client/windows/growing-list';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { familySideColor } from '#source/client/family/family-side';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { iconHtml } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { agentPrompt, documentsAbout, documentStem } from '#source/client/questions/agent-prompt';
import { QuestionSection, questionSections } from '#source/client/questions/question-section';
import { gapText, knownFacts, routeText } from '#source/client/questions/question-title';
import { fileHtml } from '#source/client/suggestions/suggestions-markup';
import { journalTexts } from '#source/client/texts/journal-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import {
  hypothesisCountText,
  missingText,
  questionsTexts,
  sectionTexts,
} from '#source/client/texts/questions-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';
import { tabCountHtml } from '#source/client/windows/tab-count';

export enum QuestionTab {
  INQUIRIES = 'inquiries',
  JOURNAL = 'journal',
  OPEN = 'open',
}

const tabs = [QuestionTab.OPEN, QuestionTab.INQUIRIES, QuestionTab.JOURNAL] as const;
const tabByName = new Map<string, QuestionTab>(tabs.map((tab) => [tab, tab]));
const COPY_ICON =
  '<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="18"><rect height="12" rx="2.500" width="12" x="8.500" y="8.500"/><path d="M5.500 15.500h-.500a2 2 0 0 1-2-2v-8.500a2 2 0 0 1 2-2h8.500a2 2 0 0 1 2 2v.500"/></svg>';
const EXAMPLE_BOOK = 7;
const EXAMPLE_SHEET = 56;
const MAXIMUM_NOTE_LENGTH = 500;
const ROWS_START = '<ul class="suggestion-rows" data-rows>';

export function backButtonHtml(title: string): string {
  return `<button class="suggestions-back" data-back type="button">${iconHtml('back')}${title}</button>`;
}

export function copyButtonHtml(): string {
  return `<button aria-label="${questionsTexts.copy}" class="button button-icon question-copy" data-copy data-label="${questionsTexts.copy}" type="button">${COPY_ICON}</button>`;
}

export function findFormHtml(): string {
  return `<form class="sheet-foot" data-element="find-form" novalidate><label class="field-label file-choice">${iconHtml('clip', { className: 'clip-icon' })}<span data-element="find-file-names">${questionsTexts.attach}</span><input accept="image/*,application/pdf" class="file-choice-input" data-element="find-files" multiple type="file" /></label><label class="field-label sheet-label" for="find-note">${questionsTexts.noteLabel}</label><textarea aria-describedby="find-hint" class="ui-textarea" data-element="find-note" id="find-note" maxlength="${String(MAXIMUM_NOTE_LENGTH)}" placeholder="${questionsTexts.noteExample(EXAMPLE_BOOK, EXAMPLE_SHEET)}"></textarea><p aria-live="polite" class="hint" data-element="find-hint" id="find-hint">${questionsTexts.findHint}</p><button class="button" data-cancel type="button">${questionsTexts.cancel}</button><button class="button primary" data-element="find-send" type="submit">${questionsTexts.send}</button></form>`;
}

export function listTitleHtml(): string {
  return `<h2 class="window-title">${questionsTexts.title}</h2>`;
}

export function questionsMessageHtml(text: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(text)}</p><button class="button" data-retry type="button">${questionsTexts.retry}</button></div>`;
}

export function questionActionsHtml(finds: ReadonlyArray<Find>): string {
  const text = finds.length === 0 ? questionsTexts.found : questionsTexts.foundMore;
  return `<div class="sheet-foot"><button class="button primary" data-found type="button">${text}</button></div>`;
}

export function questionHtml(question: Question): string {
  const { gaps, hypotheses, personId, title } = question;
  const person = findPerson(personId);
  const facts = person == null ? [] : knownFacts(person);
  const documents = documentsAbout(personId).map((document) => documentStem(document.title));
  return [
    `<div class="question-head"><h3 class="question-title">${escapedHtml(title)}</h3><span data-element="question-copy"></span></div>`,
    gaps.length === 0
      ? ''
      : `<p class="hint">${escapedHtml(missingText(gaps.map((gap) => gapText(gap))))}</p>`,
    sectionHtml(
      questionsTexts.known,
      facts.length === 0
        ? ''
        : `<dl class="question-facts">${facts.map(({ label, text }) => `<div class="question-fact"><dt class="question-fact-label">${label}</dt><dd>${escapedHtml(text)}</dd></div>`).join('')}</dl>`,
    ),
    sectionHtml(
      questionsTexts.hypotheses,
      hypotheses.length === 0
        ? ''
        : `<div>${hypotheses.map((hypothesis) => hypothesisHtml(hypothesis)).join('')}</div><p class="hint">${questionsTexts.hypothesesHint}</p>`,
    ),
    '<div data-element="question-attempts"></div>',
    personId == null
      ? ''
      : sectionHtml(questionsTexts.where, routesHtml(question, person?.searchHint)),
    sectionHtml(questionsTexts.notes, textListHtml(person?.notes ?? [])),
    sectionHtml(questionsTexts.consulted, textListHtml(documents)),
    '<div data-element="question-private"></div>',
  ].join('');
}

export function questionList(
  questions: ReadonlyArray<Question>,
  chosen: ReadonlyArray<QuestionSection> | null = null,
): ReadonlyArray<ListSection> {
  if (questions.length === 0) {
    return [
      plainSection(
        emptyListHtml({
          drawing: EmptyDrawing.QUESTION,
          hint: questionsTexts.emptyQuestionsHint,
          title: questionsTexts.emptyQuestions,
        }),
      ),
    ];
  }
  if (chosen?.length === 1) {
    return [
      {
        closing: '</ul>',
        opening: ROWS_START,
        rows: rowsOf(questions.filter(({ section }) => chosen.includes(section))),
      },
    ];
  }
  return (chosen ?? questionSections).map((section) => {
    const listed = questions.filter((question) => question.section === section);
    return {
      closing: '</ul></section>',
      opening: `<section class="question-section"><h3 class="question-section-title">${sectionTexts[section]} <small class="question-count">${String(listed.length)}</small></h3>${ROWS_START}`,
      rows: rowsOf(listed),
    };
  });
}

export function questionsAddress(tab: QuestionTab, kinds: FilterChoices): string {
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      return tab;
    case QuestionTab.OPEN:
      return (kinds ?? []).join(VALUE_SEPARATOR);
  }
}

export function questionTabFrom(value: string): QuestionTab | null {
  return tabByName.get(value) ?? null;
}

export function questionTabsHtml(chosen: QuestionTab, counts: Record<QuestionTab, number>): string {
  const texts = {
    [QuestionTab.INQUIRIES]: journalTexts.tabInquiries,
    [QuestionTab.JOURNAL]: journalTexts.tabJournal,
    [QuestionTab.OPEN]: questionsTexts.tabOpen,
  } satisfies Record<QuestionTab, string>;
  const buttons = tabs.map(
    (tab) =>
      `<button aria-pressed="${String(tab === chosen)}" class="suggestion-tab" data-tab="${tab}" type="button">${texts[tab]}${tabCountHtml(counts[tab])}</button>`,
  );
  return `<div aria-label="${questionsTexts.tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function privateHtml(question: Question, finds: ReadonlyArray<Find>): string {
  const prompt = `<p class="agent-prompt" data-element="agent-prompt">${escapedHtml(agentPrompt(question))}</p>`;
  return `<div class="question-mark">${adminBadgeHtml()}</div>${findsHtml(finds)}${sectionHtml(questionsTexts.agentTitle, prompt)}`;
}

export function waitingListHtml(questions: ReadonlyArray<Question>): string {
  return questions.length === 0
    ? ''
    : `<section class="question-section"><h3 class="question-section-title">${questionsTexts.waitingCheck} <small class="question-count">${String(questions.length)}</small>${adminBadgeHtml()}</h3>${rowsHtml(questions)}</section>`;
}

function badgeHtml({ badge, isClue }: Hypothesis): string {
  return `<span class="badge-corner"><span class="${isClue ? 'badge warning' : 'badge'}" data-part="badge">${badge}</span></span>`;
}

function findHtml({ createdAt, files, message }: Find): string {
  const text =
    message.length === 0 ? '' : `<p class="suggestion-event-text">${escapedHtml(message)}</p>`;
  return `<li class="suggestion-event"><time class="suggestion-event-time" datetime="${escapedHtml(createdAt)}">${fullMomentText(createdAt) ?? ''}</time>${text}${files.map((file) => fileHtml(file)).join('')}</li>`;
}

function findsHtml(finds: ReadonlyArray<Find>): string {
  const steps = [
    stepHtml(true, questionsTexts.saved, ''),
    stepHtml(false, questionsTexts.inTree, questionsTexts.inTreeDetail),
  ];
  return sectionHtml(
    questionsTexts.sentTitle,
    finds.length === 0
      ? ''
      : `<ol class="find-steps">${steps.join('')}</ol><ul class="suggestion-events">${finds.map((find) => findHtml(find)).join('')}</ul>`,
  );
}

function hypothesisHtml(hypothesis: Hypothesis): string {
  const { bodyHtml, id, title } = hypothesis;
  const [rowClass, titleHtml] = isGuest()
    ? ['row', `<span>${title}</span>`]
    : [
        'row hypothesis',
        `<button aria-haspopup="dialog" class="hypothesis-button" data-hypothesis-id="${id}" type="button">${title}</button>`,
      ];
  return `<div class="${rowClass}" data-part="hypothesis"><div><div class="row-title">${titleHtml}${badgeHtml(hypothesis)}</div>${bodyHtml}</div></div>`;
}

function rowHtml(question: Question): string {
  const { gaps, hypotheses, id, personId, section, title } = question;
  const person = findPerson(personId);
  const [, ...others] = gaps;
  const details = [
    others.length === 0 ? '' : missingText(others.map((gap) => gapText(gap))),
    hypotheses.length === 0 || section === QuestionSection.HYPOTHESES
      ? ''
      : hypothesisCountText(hypotheses.length),
  ].filter((text) => text.length > 0);
  const color = person == null ? 'var(--neutral)' : familySideColor(person.id);
  const small = details
    .map((text) => `<small class="suggestion-detail">${escapedHtml(text)}</small>`)
    .join('');
  return `<li class="suggestion-item"><button class="suggestion-row" data-question-id="${escapedHtml(id)}" type="button"><span aria-hidden="true" class="question-letters" style="--color:${color}">${person == null ? '?' : escapedHtml(initials(person.name))}</span><span><b class="suggestion-title">${escapedHtml(title)}</b>${small}</span></button></li>`;
}

function routesHtml(question: Question, searchHint: string | undefined): string {
  const hint = searchHint == null ? '' : `<p>${escapedHtml(searchHint)}</p>`;
  const routes = question.routes.map((route) => {
    const { collections, reason, title, where } = routeText(route);
    const shelf = collections.length === 0 ? '' : `<p>${escapedHtml(collections)}</p>`;
    return `<li><b>${escapedHtml(title)}</b><p>${escapedHtml(where)}</p>${shelf}<p class="hint">${reason}</p></li>`;
  });
  if (routes.length === 0) {
    return hint.length > 0 ? hint : `<p class="hint">${questionsTexts.withoutClue}</p>`;
  }
  return `${hint}<ul class="question-routes">${routes.join('')}</ul><p class="hint">${questionsTexts.whereHint}</p>`;
}

function rowsHtml(questions: ReadonlyArray<Question>): string {
  return `<ul class="suggestion-rows">${questions.map((question) => rowHtml(question)).join('')}</ul>`;
}

function rowsOf(questions: ReadonlyArray<Question>): ListSection['rows'] {
  return questions.map((question) => (): string => rowHtml(question));
}

function sectionHtml(title: string, html: string): string {
  return html.length === 0
    ? ''
    : `<section class="suggestion-section"><h3 class="suggestion-section-title">${title}</h3>${html}</section>`;
}

function stepHtml(isDone: boolean, label: string, detail: string): string {
  const small = detail.length === 0 ? '' : `<small class="find-step-detail">${detail}</small>`;
  return `<li class="find-step" data-done="${String(isDone)}"><span>${label}${small}</span></li>`;
}

function textListHtml(texts: ReadonlyArray<string>): string {
  return texts.length === 0
    ? ''
    : `<ul class="question-texts">${texts.map((text) => `<li class="question-text">${escapedHtml(text)}</li>`).join('')}</ul>`;
}
