import type { Hypothesis } from '#source/client/family/family-types';
import type { Find } from '#source/client/mysteries/finds-client';
import type { Mystery } from '#source/client/mysteries/mysteries';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { familySideColor } from '#source/client/family/family-side';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { agentPrompt, documentsAbout, documentStem } from '#source/client/mysteries/agent-prompt';
import { gapText, knownFacts, routeText } from '#source/client/mysteries/mystery-question';
import { MysterySection, mysterySections } from '#source/client/mysteries/mystery-section';
import { escapedHtml } from '#source/client/page/dom';
import { BACK_ICON, CLIP_ICON, fileHtml } from '#source/client/suggestions/suggestions-markup';
import { fullMomentText } from '#source/client/texts/moment-texts';
import {
  hypothesisCountText,
  missingText,
  mysteriesTexts,
  sectionTexts,
} from '#source/client/texts/mysteries-texts';

export enum MysteryTab {
  OPEN = 'open',
  WAITING = 'waiting',
}

const EXAMPLE_BOOK = 7;
const EXAMPLE_SHEET = 56;
const MAXIMUM_NOTE_LENGTH = 500;
const SEE_MYSTERIES_ACTION = `<button class="button" data-tab="${MysteryTab.OPEN}" type="button">${mysteriesTexts.seeMysteries}</button>`;

export function findFormHtml(): string {
  return `<form class="sheet-foot" data-element="find-form" novalidate><label class="file-choice">${CLIP_ICON}<span data-element="find-file-names">${mysteriesTexts.attach}</span><input accept="image/*,application/pdf" data-element="find-files" multiple type="file" /></label><label for="find-note">${mysteriesTexts.noteLabel}</label><textarea aria-describedby="find-hint" class="ui-textarea" data-element="find-note" id="find-note" maxlength="${String(MAXIMUM_NOTE_LENGTH)}" placeholder="${mysteriesTexts.noteExample(EXAMPLE_BOOK, EXAMPLE_SHEET)}"></textarea><p aria-live="polite" class="hint" data-element="find-hint" id="find-hint">${mysteriesTexts.findHint}</p><button class="button" data-cancel type="button">${mysteriesTexts.cancel}</button><button class="button primary" data-element="find-send" type="submit">${mysteriesTexts.send}</button></form>`;
}

export function listTitleHtml(): string {
  return `<h2>${mysteriesTexts.title}</h2>`;
}

export function mysteriesMessageHtml(text: string, canRetry: boolean): string {
  const retry = canRetry
    ? `<button class="button" data-retry type="button">${mysteriesTexts.retry}</button>`
    : '';
  return `<div class="sheet-message"><p>${escapedHtml(text)}</p>${retry}</div>`;
}

export function mysteryActionsHtml(finds: ReadonlyArray<Find>): string {
  const text = finds.length === 0 ? mysteriesTexts.found : mysteriesTexts.foundMore;
  return `<div class="sheet-foot"><button class="button primary" data-copy type="button">${mysteriesTexts.copy}</button><button class="button" data-found type="button">${text}</button></div>`;
}

export function mysteryHtml(mystery: Mystery): string {
  const { gaps, hypotheses, personId, question } = mystery;
  const person = findPerson(personId);
  const facts = person == null ? [] : knownFacts(person);
  const documents = documentsAbout(personId).map(({ title }) => documentStem(title));
  return [
    `<h3 class="mystery-question">${escapedHtml(question)}</h3>`,
    gaps.length === 0
      ? ''
      : `<p class="hint">${escapedHtml(missingText(gaps.map((gap) => gapText(gap))))}</p>`,
    sectionHtml(
      mysteriesTexts.known,
      facts.length === 0
        ? ''
        : `<dl class="mystery-facts">${facts.map(({ label, text }) => `<div><dt>${label}</dt><dd>${escapedHtml(text)}</dd></div>`).join('')}</dl>`,
    ),
    sectionHtml(
      mysteriesTexts.hypotheses,
      hypotheses.length === 0
        ? ''
        : `<div>${hypotheses.map((hypothesis) => hypothesisHtml(hypothesis)).join('')}</div><p class="hint">${mysteriesTexts.hypothesesHint}</p>`,
    ),
    personId == null ? '' : sectionHtml(mysteriesTexts.where, routesHtml(mystery)),
    sectionHtml(mysteriesTexts.notes, textListHtml(person?.notes ?? [])),
    sectionHtml(mysteriesTexts.consulted, textListHtml(documents)),
    '<div data-element="mystery-private"></div>',
  ].join('');
}

export function kindSelectHtml(
  mysteries: ReadonlyArray<Mystery>,
  chosen: MysterySection | null,
): string {
  const options = mysterySections.flatMap((section) => {
    const count = countIn(mysteries, section);
    const text = `${sectionTexts[section]} (${String(count)})`;
    return count === 0 ? [] : [optionHtml(section, text, section === chosen)];
  });
  const everyText = `${mysteriesTexts.everyKind} (${String(mysteries.length)})`;
  return options.length <= 1
    ? ''
    : `<div class="mystery-kind"><select aria-label="${mysteriesTexts.kindLabel}" data-element="mystery-kind">${optionHtml('', everyText, chosen == null)}${options.join('')}</select></div>`;
}

export function mysteryListHtml(
  mysteries: ReadonlyArray<Mystery>,
  chosen: MysterySection | null = null,
): string {
  if (mysteries.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.QUESTION,
      hint: mysteriesTexts.emptyMysteriesHint,
      title: mysteriesTexts.emptyMysteries,
    });
  }
  if (chosen != null) {
    return rowsHtml(mysteries.filter(({ section }) => section === chosen));
  }
  return mysterySections
    .map((section) => {
      const listed = mysteries.filter((mystery) => mystery.section === section);
      return listed.length === 0
        ? ''
        : `<section class="mystery-section"><h3>${sectionTexts[section]} <small>${String(listed.length)}</small></h3>${rowsHtml(listed)}</section>`;
    })
    .join('');
}

export function mysteryTabsHtml(chosen: MysteryTab, counts: Record<MysteryTab, number>): string {
  const texts = {
    [MysteryTab.OPEN]: mysteriesTexts.tabOpen,
    [MysteryTab.WAITING]: mysteriesTexts.tabWaiting,
  } satisfies Record<MysteryTab, string>;
  const buttons = Object.values(MysteryTab).map(
    (tab) =>
      `<button aria-pressed="${String(tab === chosen)}" data-tab="${tab}" type="button">${texts[tab]} ${String(counts[tab])}</button>`,
  );
  return `<div aria-label="${mysteriesTexts.tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function mysteryTitleHtml(): string {
  return `<button class="suggestions-back" data-back type="button">${BACK_ICON}${mysteriesTexts.title}</button>`;
}

export function privateHtml(mystery: Mystery, finds: ReadonlyArray<Find>): string {
  const prompt = `<p class="agent-prompt" data-element="agent-prompt">${escapedHtml(agentPrompt(mystery))}</p>`;
  return `${findsHtml(finds)}${sectionHtml(mysteriesTexts.agentTitle, prompt)}`;
}

export function waitingListHtml(mysteries: ReadonlyArray<Mystery>): string {
  if (mysteries.length === 0) {
    return emptyListHtml({
      action: SEE_MYSTERIES_ACTION,
      drawing: EmptyDrawing.LETTER,
      hint: mysteriesTexts.emptyWaitingHint,
      title: mysteriesTexts.emptyWaiting,
    });
  }
  const status = `<span class="suggestion-status">${mysteriesTexts.waitingCheck}</span>`;
  return `<ul class="suggestion-rows">${mysteries.map((mystery) => rowHtml(mystery, status)).join('')}</ul>`;
}

function badgeHtml({ badge, isClue }: Hypothesis): string {
  return `<span class="badge-corner"><span class="${isClue ? 'badge warning' : 'badge'}">${badge}</span></span>`;
}

function countIn(mysteries: ReadonlyArray<Mystery>, section: MysterySection): number {
  return mysteries.filter((mystery) => mystery.section === section).length;
}

function findHtml({ createdAt, files, message }: Find): string {
  const text = message.length === 0 ? '' : `<p>${escapedHtml(message)}</p>`;
  return `<li><time datetime="${escapedHtml(createdAt)}">${fullMomentText(createdAt) ?? ''}</time>${text}${files.map((file) => fileHtml(file)).join('')}</li>`;
}

function findsHtml(finds: ReadonlyArray<Find>): string {
  const steps = [
    stepHtml(true, mysteriesTexts.saved, ''),
    stepHtml(false, mysteriesTexts.inTree, mysteriesTexts.inTreeDetail),
  ];
  return sectionHtml(
    mysteriesTexts.sentTitle,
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
  return `<div class="${rowClass}"><div><div class="row-title">${titleHtml}${badgeHtml(hypothesis)}</div>${bodyHtml}</div></div>`;
}

function optionHtml(value: string, text: string, isSelected: boolean): string {
  return `<option${isSelected ? ' selected' : ''} value="${value}">${text}</option>`;
}

function rowHtml(mystery: Mystery, status: string): string {
  const { gaps, hypotheses, id, personId, question, section } = mystery;
  const person = findPerson(personId);
  const [, ...others] = gaps;
  const details = [
    others.length === 0 ? '' : missingText(others.map((gap) => gapText(gap))),
    hypotheses.length === 0 || section === MysterySection.HYPOTHESES
      ? ''
      : hypothesisCountText(hypotheses.length),
  ].filter((text) => text.length > 0);
  const color = person == null ? 'var(--neutral)' : familySideColor(person.id);
  const small = details.map((text) => `<small>${escapedHtml(text)}</small>`).join('');
  return `<li><button class="suggestion-row" data-mystery-id="${escapedHtml(id)}" type="button"><span aria-hidden="true" class="mystery-letters" style="--color:${color}">${person == null ? '?' : escapedHtml(initials(person.name))}</span><span><b>${escapedHtml(question)}</b>${small}${status}</span></button></li>`;
}

function routesHtml(mystery: Mystery): string {
  const routes = mystery.routes.map((route) => {
    const { collections, reason, title, where } = routeText(route);
    const shelf = collections.length === 0 ? '' : `<p>${escapedHtml(collections)}</p>`;
    return `<li><b>${escapedHtml(title)}</b><p>${escapedHtml(where)}</p>${shelf}<p class="hint">${reason}</p></li>`;
  });
  return routes.length === 0
    ? `<p class="hint">${mysteriesTexts.withoutClue}</p>`
    : `<ul class="mystery-routes">${routes.join('')}</ul><p class="hint">${mysteriesTexts.whereHint}</p>`;
}

function rowsHtml(mysteries: ReadonlyArray<Mystery>): string {
  return `<ul class="suggestion-rows">${mysteries.map((mystery) => rowHtml(mystery, '')).join('')}</ul>`;
}

function sectionHtml(title: string, html: string): string {
  return html.length === 0
    ? ''
    : `<section class="suggestion-section"><h3>${title}</h3>${html}</section>`;
}

function stepHtml(isDone: boolean, label: string, detail: string): string {
  const small = detail.length === 0 ? '' : `<small>${detail}</small>`;
  return `<li data-done="${String(isDone)}"><span>${label}${small}</span></li>`;
}

function textListHtml(texts: ReadonlyArray<string>): string {
  return texts.length === 0
    ? ''
    : `<ul class="mystery-texts">${texts.map((text) => `<li>${escapedHtml(text)}</li>`).join('')}</ul>`;
}
