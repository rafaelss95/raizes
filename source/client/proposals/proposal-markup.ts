import type { CitedPerson } from '#source/client/family/document-record';
import type { Family } from '#source/client/family/family-types';
import type { Answers } from '#source/client/proposals/doubt-tokens';
import type { ShownChange } from '#source/client/proposals/proposal-changes';
import type { Reading, TextRange } from '#source/client/proposals/proposal-reading';
import type { Proposal, ProposalDoubt } from '#source/client/proposals/read-proposal';
import type { HistoryLine } from '#source/client/tree-changes/history-rows';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { isReservedDocument } from '#source/client/family/document-access';
import { initials } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { ChangeState } from '#source/client/proposals/change-state';
import { answeredText, answerOf, DOUBT_PATTERN } from '#source/client/proposals/doubt-tokens';
import {
  approveText,
  doubtCountText,
  proposalTexts,
  roleText,
  stateTexts,
} from '#source/client/texts/proposal-texts';

const ANSWER_LENGTH = 120;
const CHEVRON =
  '<svg aria-hidden="true" class="proposal-chevron" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M9 5l7 7-7 7"/></svg>';
export const PARTS_HTML = `${partHtml('title')}${partHtml('written')}${partHtml('doubts')}${partHtml('people')}${partHtml('changes')}${partHtml('note')}`;

enum PersonState {
  LIKELY = 'likely',
  NEW = 'new',
  OUTSIDE = 'outside',
  TREE = 'tree',
}

const personStates = {
  [PersonState.LIKELY]: { hint: proposalTexts.likelyHint, label: proposalTexts.likely },
  [PersonState.NEW]: { hint: proposalTexts.newHint, label: proposalTexts.newPerson },
  [PersonState.OUTSIDE]: { hint: proposalTexts.outsideHint, label: proposalTexts.outside },
  [PersonState.TREE]: { hint: '', label: proposalTexts.inTree },
} satisfies Record<PersonState, StateWords>;

export function changesHtml(
  changes: ReadonlyArray<ShownChange>,
  answers: Answers,
  { chosen, isLocked }: ShownChoice,
): string {
  const cards = changes.map((change) => {
    const { id, lines, quote, state, title } = change;
    const isOpen = state === ChangeState.OPEN;
    const isChosen = isOpen && chosen.has(id);
    const reason = stateTexts[state] == null ? '' : noteHtml(stateTexts[state]);
    return `<li class="proposal-change"${isChosen ? ' data-chosen' : ''}><label class="field-label proposal-choice"><input class="proposal-tick" data-proposed="${id}" type="checkbox"${isChosen ? ' checked' : ''}${isOpen && !isLocked ? '' : ' disabled'}><span><b class="proposal-line">${escapedHtml(title)}</b>${lines.map((line) => lineHtml(line)).join('')}${reason}</span></label><button class="proposal-quote" data-change-place="${id}" type="button">"${escapedHtml(answeredText(quote, answers))}"</button></li>`;
  });
  return `<h3 class="proposal-heading">${proposalTexts.changes}</h3>${cards.length === 0 ? `<p class="hint">${proposalTexts.treeStays}</p>` : `<ul class="proposal-changes">${cards.join('')}</ul>`}`;
}

export function chooserHtml(problem: string | null): string {
  const failure =
    problem == null ? '' : `<p class="proposal-problem" role="alert">${escapedHtml(problem)}</p>`;
  return emptyListHtml({
    action: `${failure}${fileHtml(proposalTexts.choose, 'button primary')}`,
    drawing: EmptyDrawing.LENS,
    hint: proposalTexts.chooseHint,
    title: proposalTexts.chooseTitle,
  });
}

export function doubtsHtml(
  doubts: ReadonlyArray<ProposalDoubt>,
  answers: Answers,
  { isLocked, writingId }: DoubtLook,
): string | null {
  if (doubts.length === 0) {
    return null;
  }
  const items = doubts.map(({ id, question }) => {
    const answer = answers.get(id) ?? '';
    const form = `<form class="proposal-answer" data-answer-form="${id}"><label class="field-label proposal-answer-field">${proposalTexts.answerLabel}<input autocomplete="off" class="ui-input" data-element="proposal-answer" maxlength="${String(ANSWER_LENGTH)}" type="text" value="${escapedHtml(answer)}"></label><button class="button" data-clear-answer="${id}" type="button">${proposalTexts.clearAnswer}</button><button class="button primary" type="submit">${proposalTexts.keepAnswer}</button></form>`;
    const buttons = `<div class="proposal-pair"><button class="button" data-doubt-place="${id}" type="button">${proposalTexts.seeInPicture}</button><button class="button" data-write="${id}" type="button"${isLocked ? ' disabled' : ''}>${proposalTexts.write}</button></div>`;
    const known = answer.length === 0 ? '' : `<p><b>${escapedHtml(answer)}</b></p>`;
    return `<li class="proposal-doubt"><p>${escapedHtml(question)}</p>${writingId === id ? form : `${known}${buttons}`}</li>`;
  });
  const isAnswered = doubts.every(({ id }) => answers.has(id));
  return `<h3 class="proposal-heading">${doubtCountText(doubts.length)}</h3><ul class="proposal-doubts">${items.join('')}</ul>${isAnswered ? '' : `<p class="hint">${proposalTexts.unreadHint}</p>`}`;
}

export function footHtml(changeCount: number): string {
  return `<button class="button" data-later type="button">${proposalTexts.later}</button><button class="button primary" data-element="proposal-approve" type="button">${approveText(changeCount)}</button>`;
}

export function peopleHtml(people: Proposal['people'], answers: Answers, family: Family): string {
  const cited = new Map(people.map(({ person }) => [person.id, person]));
  const rows = people.map(({ person }, index) => {
    const name = answeredText(person.name, answers);
    const about = cited.get(person.of ?? '')?.name ?? null;
    const role = roleText(person, about == null ? null : answeredText(about, answers));
    return personHtml(person, { family, index, name, role });
  });
  return `<h3 class="proposal-heading">${proposalTexts.people}</h3><div class="proposal-people">${rows.join('')}</div>`;
}

export function titleHtml({ document: { location, title, year } }: Proposal): string {
  const heading = title.includes(year) ? title : `${title}, ${year}`;
  return `<b class="proposal-document">${escapedHtml(heading)}</b><small class="proposal-note">${escapedHtml(location)}</small>`;
}

export function placeNoteHtml({ document }: Proposal): string {
  const text = isReservedDocument(document) ? proposalTexts.forFew : proposalTexts.forFamily;
  return `<p class="hint">${text}</p>${fileHtml(proposalTexts.chooseOther, 'button')}`;
}

export function writtenHtml(reading: Reading, active: TextRange, answers: Answers): string {
  const lines = reading.lines.map((_line, lineIndex) => {
    const pieces = reading.pieces.filter((piece) => piece.lineIndex === lineIndex);
    const next = reading.pieces.find((piece) => piece.lineIndex === lineIndex + 1);
    const end = pieces.at(-1)?.end ?? 0;
    const space = next == null || next.start === end ? '' : ' ';
    const text = pieces.map((piece) => pieceHtml(piece, active, answers)).join('');
    return `<span data-line="${String(lineIndex)}" role="button" tabindex="0">${text}</span>${space}`;
  });
  return `<h3 class="proposal-heading">${proposalTexts.written}</h3><p class="proposal-text">${lines.join('')}</p><p class="hint">${proposalTexts.phraseHint}</p>`;
}

function fileHtml(text: string, className: string): string {
  return `<label class="${className} field-label proposal-file">${text}<input accept=".json,application/json" class="proposal-file-input" data-element="proposal-file" type="file"></label>`;
}

function lineHtml({ after, before, label }: HistoryLine): string {
  const old =
    before.length === 0 ? '' : noteHtml(`${proposalTexts.before}: ${escapedHtml(before)}`);
  const name = label.length === 0 ? '' : `${escapedHtml(label)}: `;
  return `<span class="proposal-line">${name}${escapedHtml(after)}</span>${old}`;
}

function noteHtml(html: string): string {
  return `<small class="proposal-line proposal-note">${html}</small>`;
}

function partHtml(name: string): string {
  return `<section class="proposal-part proposal-part-${name}" data-element="proposal-part-${name}"></section>`;
}

function personHtml(person: CitedPerson, { family, index, name, role }: PersonRow): string {
  const known = family.people.find(({ id }) => id === person.match?.personId);
  const state = stateOf(person, known != null);
  const { hint, label } = personStates[state];
  const facts =
    known == null
      ? []
      : [
          known.name,
          known.birth == null ? [] : `${proposalTexts.born}: ${known.birth}`,
          known.death == null ? [] : `${proposalTexts.died}: ${known.death}`,
        ].flat();
  const texts = [hint, person.match?.reason ?? '', facts].flat().filter((text) => text.length > 0);
  return `<details class="proposal-person" data-state="${state}"><summary class="proposal-summary"><span aria-hidden="true" class="proposal-initials">${escapedHtml(initials(person.name.replaceAll(DOUBT_PATTERN, '').trim()))}</span><span><b class="proposal-line">${escapedHtml(name)}</b>${noteHtml(escapedHtml(role))}</span><span class="proposal-state">${label}</span>${CHEVRON}</summary>${texts.map((text) => `<p class="proposal-fact">${escapedHtml(text)}</p>`).join('')}<button class="button" data-person-place="${String(index)}" type="button">${proposalTexts.seeInPicture}</button></details>`;
}

function pieceHtml(
  { doubtId, end, personId, start, text }: Reading['pieces'][number],
  active: TextRange,
  answers: Answers,
): string {
  if (doubtId != null) {
    const isAnswered = answers.has(doubtId);
    return `<span class="${isAnswered ? 'proposal-answered' : 'proposal-unread'}">${escapedHtml(answerOf(doubtId, answers))}</span>`;
  }
  const from = Math.min(Math.max(active.start - start, 0), text.length);
  const to = Math.max(Math.min(active.end - start, text.length), from);
  const marked = end <= active.start || start >= active.end ? '' : text.slice(from, to);
  const html =
    marked.length === 0
      ? escapedHtml(text)
      : `${escapedHtml(text.slice(0, from))}<mark class="proposal-phrase">${escapedHtml(marked)}</mark>${escapedHtml(text.slice(to))}`;
  return personId == null ? html : `<u class="proposal-known">${html}</u>`;
}

function stateOf({ match }: CitedPerson, isKnown: boolean): PersonState {
  if (match == null) {
    return PersonState.OUTSIDE;
  } else if (!isKnown) {
    return PersonState.NEW;
  }
  return match.isProbable === true ? PersonState.LIKELY : PersonState.TREE;
}

type DoubtLook = { isLocked: boolean; writingId: string | null };

type PersonRow = { family: Family; index: number; name: string; role: string };

type ShownChoice = { chosen: ReadonlySet<string>; isLocked: boolean };

type StateWords = { hint: string; label: string };
