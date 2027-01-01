import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { TypedDate } from '#source/client/birthdays/birth-date';
import type { ToldDate } from '#source/client/birthdays/told-dates';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { DateField, birthDateProblem, writtenDate } from '#source/client/birthdays/birth-date';
import { missingDateButtonHtml } from '#source/client/birthdays/birthday-rows';
import { readToldDates, rememberToldDate } from '#source/client/birthdays/told-dates';
import { personOf } from '#source/client/family/family-store';
import {
  chosenSenderName,
  focusSenderName,
  rememberSender,
  setUpSender,
} from '#source/client/forms/sender';
import { postSuggestion } from '#source/client/forms/submission';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { birthdayMessageText, birthdaysCopy } from '#source/client/texts/birthdays-texts';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

const LETTERS_PATTERN = /\D/gu;
const SENDER_FORM = 'birthday';
const STATUS_CLASS = 'suggestion-message';
const fields = [
  { example: '14', field: DateField.DAY, label: birthdaysCopy.dayLabel, length: 2 },
  { example: '08', field: DateField.MONTH, label: birthdaysCopy.monthLabel, length: 2 },
  { example: '1960', field: DateField.YEAR, label: birthdaysCopy.yearLabel, length: 4 },
];

export function closeDateForm(form: HTMLFormElement): void {
  form.closest('.by-date')?.querySelector('[data-by-date]')?.setAttribute('aria-expanded', 'false');
  if (isMotionReduced()) {
    form.remove();
    return;
  }
  form.style.setProperty('overflow', 'hidden');
  form
    .animate(
      [
        { height: `${form.offsetHeight}px`, opacity: 1 },
        { height: '0px', opacity: 0 },
      ],
      { duration: 240, easing: 'ease-in-out', fill: 'forwards' },
    )
    .addEventListener('finish', () => {
      form.remove();
    });
}

export function keepDigits(field: HTMLInputElement): void {
  const digits = field.value.replaceAll(LETTERS_PATTERN, '');
  Object.assign(field, { value: digits });
  if (digits.length === field.maxLength) {
    field.closest('label')?.nextElementSibling?.querySelector('input')?.focus();
  }
}

export function openDateForm(list: HTMLElement, id: string): void {
  const openedForm = list.querySelector<HTMLFormElement>('.date-form');
  if (openedForm != null) {
    closeDateForm(openedForm);
    if (openedForm.dataset.person === id) {
      return;
    }
    for (const element of openedForm.querySelectorAll<HTMLElement>('[data-element]')) {
      delete element.dataset.element;
      element.removeAttribute('id');
    }
  }
  const row = list.querySelector(`[data-by-date="${CSS.escape(id)}"]`)?.closest('.by-date');
  if (row != null) {
    addDateForm(row, id);
  }
}

export function sendDate(form: HTMLFormElement): void {
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]');
  if (button?.disabled === true) {
    return;
  }
  const date = typedDate(form);
  const problem = birthDateProblem(date, new Date());
  if (problem != null) {
    showProblem(form, problem.text);
    dateInput(form, problem.field)?.focus();
    return;
  }
  const author = chosenSenderName(SENDER_FORM);
  if (author.length === 0) {
    showProblem(form, birthdaysCopy.senderMissing);
    focusSenderName(SENDER_FORM);
    return;
  }
  button?.toggleAttribute('disabled', true);
  showStatus(form, birthdaysCopy.saving, STATUS_CLASS);
  saveDate(form, author, date).catch(() => {
    button?.toggleAttribute('disabled', false);
    showProblem(form, birthdaysCopy.connectionFailure);
  });
}

function addDateForm(row: Element, id: string): void {
  row.insertAdjacentHTML('beforeend', dateFormHtml(id));
  row.querySelector('[data-by-date]')?.setAttribute('aria-expanded', 'true');
  setUpSender(SENDER_FORM);
  const form = row.querySelector<HTMLFormElement>('.date-form:last-child');
  if (form == null) {
    return;
  }
  dateInput(form, DateField.DAY)?.focus({ preventScroll: true });
  if (isMotionReduced()) {
    row.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  } else {
    unfold(form);
  }
}

function dateFormHtml(id: string): string {
  const toldDate = readToldDates().get(id);
  const inputs = fields.map(
    ({ example, field, label, length }) =>
      `<label class="field-label">${label}<input class="ui-input" name="${field}" type="text" inputmode="numeric" maxlength="${length}" placeholder="${example}" autocomplete="off" value="${toldDate?.[field] ?? ''}"></label>`,
  );
  return `<form class="date-form" data-person="${id}" novalidate><div class="date-fields">${inputs.join('')}</div>
    <div class="sender-fields"><div class="suggestion-field sender-field"><span id="birthday-sender-label">${birthdaysCopy.senderLabel}</span><select class="ui-select" data-element="birthday-sender" aria-labelledby="birthday-sender-label"></select></div><label class="field-label other-sender" data-element="birthday-sender-other-field" hidden>${birthdaysCopy.otherSender}<input class="ui-input" data-element="birthday-sender-other" type="text" maxlength="80" placeholder="${birthdaysCopy.otherSenderExample}" autocomplete="name"></label></div>
    <button class="change-name" type="button" data-element="birthday-change-name" hidden>${birthdaysCopy.changeName}</button>
    <div class="suggestion-message" role="status" aria-live="polite"></div>
    <div class="button-row suggestion-actions"><button class="button" type="button" data-cancel>${birthdaysCopy.cancel}</button><button class="button primary" type="submit">${birthdaysCopy.save}</button></div></form>`;
}

function dateInput(form: HTMLFormElement, field: DateField): HTMLInputElement | null {
  return form.querySelector<HTMLInputElement>(`.date-fields [name="${field}"]`);
}

function finish(form: HTMLFormElement, row: Element | null, id: string): void {
  const button =
    document.querySelector(`[data-by-date="${CSS.escape(id)}"]`) ??
    row?.querySelector('[data-by-date]');
  if (button != null) {
    refreshButton(button, id);
  }
  closeDateForm(form);
  if (!isMotionReduced()) {
    row
      ?.querySelector('.day')
      ?.animate(
        [
          { transform: 'scale(.4)' },
          { offset: 0.6, transform: 'scale(1.25)' },
          { transform: 'none' },
        ],
        { duration: 480, easing: SMOOTH_EASING },
      );
  }
}

function refreshButton(button: Element, id: string): void {
  const isExpanded = button.getAttribute('aria-expanded') ?? 'false';
  button.insertAdjacentHTML('beforebegin', missingDateButtonHtml(id));
  button.previousElementSibling?.setAttribute('aria-expanded', isExpanded);
  button.remove();
}

function rememberAuthor(form: HTMLFormElement, author: string): void {
  if (document.body.contains(form)) {
    rememberSender(SENDER_FORM, author);
  } else {
    storeText(StorageKey.AUTHOR, author);
  }
}

async function saveDate(form: HTMLFormElement, author: string, date: TypedDate): Promise<void> {
  const id = form.dataset.person ?? '';
  const row = form.closest('.by-date');
  const answer = await sentDate(id, author, date);
  if (answer.isAccepted) {
    rememberToldDate(id, toldDateFrom(date));
    rememberAuthor(form, author);
    finish(form, row, id);
  } else {
    form.querySelector('[type="submit"]')?.toggleAttribute('disabled', false);
    showProblem(form, answer.problem ?? birthdaysCopy.failure);
  }
}

async function sentDate(id: string, author: string, date: TypedDate): Promise<SuggestionAnswer> {
  const message = birthdayMessageText(writtenDate(date), date.year.length > 0);
  const response = await postSuggestion({
    [wireFields.author]: author,
    [wireFields.kind]: SuggestionKind.PERSON,
    [wireFields.message]: message,
    [wireFields.personId]: id,
    [wireFields.personName]: personOf(id).name,
  });
  return answerFrom(await response.text());
}

function answerFrom(text: string): SuggestionAnswer {
  const answer = parsedJson(text);
  const problem = valueAt(answer, wireFields.failure);
  return {
    isAccepted: valueAt(answer, wireFields.isSuccessful) === true,
    problem: typeof problem === 'string' ? problem : null,
  };
}

function showProblem(form: HTMLFormElement, text: string): void {
  showStatus(form, text, `${STATUS_CLASS} error`);
}

function showStatus(form: HTMLFormElement, text: string, className: string): void {
  const status = form.querySelector(`.${STATUS_CLASS}`);
  if (status != null) {
    status.textContent = text;
    status.className = className;
  }
}

function toldDateFrom({ day, month, year }: TypedDate): ToldDate {
  return {
    day: numberFrom(day),
    month: numberFrom(month),
    year: year.length === 0 ? null : numberFrom(year),
  };
}

function typedDate(form: HTMLFormElement): TypedDate {
  const valueOf = (field: DateField): string => dateInput(form, field)?.value.trim() ?? '';
  return {
    [DateField.DAY]: valueOf(DateField.DAY),
    [DateField.MONTH]: valueOf(DateField.MONTH),
    [DateField.YEAR]: valueOf(DateField.YEAR),
  };
}

function unfold(form: HTMLFormElement): void {
  form.style.setProperty('overflow', 'hidden');
  form
    .animate(
      [
        { height: '0px', opacity: 0 },
        { height: `${form.offsetHeight}px`, opacity: 1 },
      ],
      { duration: 300, easing: SMOOTH_EASING },
    )
    .addEventListener('finish', () => {
      form.style.removeProperty('overflow');
      form.closest('.by-date')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
}

type SuggestionAnswer = { isAccepted: boolean; problem: string | null };
