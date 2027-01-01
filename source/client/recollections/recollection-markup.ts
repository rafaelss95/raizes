import type { AnswerChoice } from '#source/client/recollections/answer-choices';
import type { Recollection } from '#source/client/recollections/recollections';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { waitingHtml } from '#source/client/dialogs/loading';
import { monogramHtml } from '#source/client/family/monogram';
import { escapedHtml } from '#source/client/page/dom';
import { answerChoices } from '#source/client/recollections/answer-choices';
import { AnswerShape, answerShapeOf } from '#source/client/recollections/recollection-kind';
import { questionFor } from '#source/client/recollections/recollection-words';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { recollectionTexts } from '#source/client/texts/recollection-texts';

export enum AnswerField {
  DAY = 'day',
  FATHER = 'father',
  MONTH = 'month',
  MOTHER = 'mother',
  TEXT = 'text',
  YEAR = 'year',
}

const ANSWER_LENGTH = 200;
const EXAMPLE_YEAR = 1958;
const dateFields = [
  { example: '14', field: AnswerField.DAY, label: birthdaysCopy.dayLabel, length: 2 },
  { example: '08', field: AnswerField.MONTH, label: birthdaysCopy.monthLabel, length: 2 },
  { example: '1960', field: AnswerField.YEAR, label: birthdaysCopy.yearLabel, length: 4 },
];

export function cardHtml(viewerId: string, recollection: Recollection): string {
  return `<div class="recollection-card-head">${facesHtml(recollection)}<div><small class="recollection-card-title">${recollectionTexts.title}</small><p class="recollection-card-question">${escapedHtml(questionFor(viewerId, recollection))}</p></div></div><div class="button-row recollection-card-actions"><button class="button" data-later type="button">${recollectionTexts.later}</button><button class="button primary" data-answer type="button">${recollectionTexts.answer}</button></div>`;
}

export function emptyHtml(): string {
  return emptyListHtml({
    drawing: EmptyDrawing.CHECK,
    hint: recollectionTexts.emptyHint,
    title: recollectionTexts.emptyTitle,
  });
}

export function loadingHtml(): string {
  return waitingHtml(recollectionTexts.loading);
}

export function outcomeHtml({ answer, hasAnother, hint, title }: Outcome): string {
  const shownAnswer =
    answer == null
      ? ''
      : `<p class="recollection-answer"><small class="recollection-answer-title">${recollectionTexts.yourAnswer}</small>${escapedHtml(answer)}</p>`;
  const another = hasAnother
    ? `<button class="button primary" data-another type="button">${recollectionTexts.another}</button>`
    : '';
  const goodbye = hasAnother
    ? ''
    : `<p class="recollection-hint">${recollectionTexts.thanksForToday}</p>`;
  return `<div class="recollection-outcome"><h3 class="recollection-title">${escapedHtml(title)}</h3>${shownAnswer}<p class="recollection-hint">${escapedHtml(hint)}</p>${goodbye}<div class="button-row"><button class="button" data-dismiss type="button">${recollectionTexts.close}</button>${another}</div></div>`;
}

export function questionHtml(viewerId: string, recollection: Recollection): string {
  const choices = answerChoices(recollection);
  return `<form class="recollection-form" data-element="recollection-form" novalidate><div class="recollection-question">${facesHtml(recollection)}<h3 class="recollection-title">${escapedHtml(questionFor(viewerId, recollection))}</h3></div>${choicesHtml(choices)}${fieldsHtml(recollection, choices.length > 0)}<p aria-live="polite" class="recollection-status" data-element="recollection-status"></p><div class="button-row"><button class="button" data-unknown type="button">${recollectionTexts.unknown}</button><button class="button" data-later type="button">${recollectionTexts.later}</button></div><button class="button primary" type="submit">${recollectionTexts.send}</button></form>`;
}

function choicesHtml(choices: ReadonlyArray<AnswerChoice>): string {
  const buttons = choices.map(
    ({ label, text }) =>
      `<button class="button recollection-choice" data-choice="${escapedHtml(text)}" type="button">${escapedHtml(label)}</button>`,
  );
  return buttons.length === 0 ? '' : `<div class="recollection-choices">${buttons.join('')}</div>`;
}

function dateFieldsHtml(): string {
  const inputs = dateFields.map(
    ({ example, field, label, length }) =>
      `<label class="field-label">${label}<input autocomplete="off" class="ui-input" data-element="recollection-${field}" inputmode="numeric" maxlength="${String(length)}" placeholder="${example}" type="text"/></label>`,
  );
  return `<div class="date-fields">${inputs.join('')}</div><p class="recollection-hint">${recollectionTexts.dayHint}</p>`;
}

function facesHtml({ people }: Recollection): string {
  return `<div class="recollection-faces">${people.map((id) => monogramHtml(id)).join('')}</div>`;
}

function fieldsHtml({ kind }: Recollection, hasChoices: boolean): string {
  switch (answerShapeOf(kind)) {
    case AnswerShape.CITY:
      return textFieldHtml(
        AnswerField.TEXT,
        hasChoices ? recollectionTexts.cityLabel : recollectionTexts.cityLabelAlone,
        recollectionTexts.cityExample,
      );
    case AnswerShape.DAY:
      return dateFieldsHtml();
    case AnswerShape.PARENTS:
      return `${textFieldHtml(AnswerField.MOTHER, recollectionTexts.mother)}${textFieldHtml(AnswerField.FATHER, recollectionTexts.father)}<p class="recollection-hint">${recollectionTexts.parentHint}</p>`;
    case AnswerShape.YEAR:
      return textFieldHtml(
        AnswerField.TEXT,
        hasChoices ? recollectionTexts.dateLabel : recollectionTexts.dateLabelAlone,
        recollectionTexts.dateExample(EXAMPLE_YEAR),
      );
  }
}

function textFieldHtml(field: AnswerField, label: string, example = ''): string {
  return `<label class="field-label">${label}<input autocomplete="off" class="ui-input" data-element="recollection-${field}" maxlength="${String(ANSWER_LENGTH)}" placeholder="${example}" type="text"/></label>`;
}

type Outcome = { answer: string | null; hasAnother: boolean; hint: string; title: string };
