import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { AccessEmail } from '#source/client/access/access-client';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import {
  accessKindTexts,
  accessTexts,
  removeEmailText,
  renewedTermText,
  savedTermText,
  termText,
} from '#source/client/texts/access-texts';
import { AccessKind, isGuestKind } from '#source/infrastructure/access-kind';

export const DEFAULT_DAY_COUNT = 7;
export const KEPT_TERM = 'kept';
const SITE_LANGUAGE = 'pt-BR';
const DAYS_IN_MONTH = 30;
const DAYS_IN_QUARTER = 90;
const dayCounts = [1, DEFAULT_DAY_COUNT, DAYS_IN_MONTH, DAYS_IN_QUARTER] as const;

export function accessDialogHtml(): string {
  return `
    <div class="access-content">
      <div class="access-head">
        <h2 autofocus class="access-title" data-element="access-title" id="access-title" tabindex="-1">${accessTexts.title}</h2>
        <button aria-label="${accessTexts.close}" class="access-button" data-access-close data-label="${accessTexts.close}" data-shape="square" data-tone="secondary" type="button">
          <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p class="access-note" id="access-note">${accessTexts.note}</p>
      <form class="access-form" data-element="access-form" novalidate>
        <div class="access-field">
          <label class="access-label" for="access-email">${accessTexts.email}</label>
          <input aria-describedby="access-hint access-status" autocapitalize="none" autocomplete="off" class="access-input" data-element="access-email" id="access-email" inputmode="email" maxlength="254" name="email" placeholder="${accessTexts.emailPlaceholder}" spellcheck="false" type="email" />
        </div>
        <div class="access-field">
          <span class="access-label" id="access-kind-label">${accessTexts.kind}</span>
          <div class="access-select"><select aria-labelledby="access-kind-label" data-element="access-kind">${kindOptionsHtml(AccessKind.FAMILY)}</select></div>
        </div>
        <div class="access-field" data-element="access-person-field">
          <span class="access-label" id="access-person-label">${accessTexts.person}</span>
          <div class="access-select"><select aria-labelledby="access-person-label" data-element="access-person">${personOptionsHtml(null)}</select></div>
        </div>
        <div class="access-field" data-element="access-term-field" hidden>
          <span class="access-label" id="access-term-label">${accessTexts.term}</span>
          <div class="access-select"><select aria-labelledby="access-term-label" data-element="access-term">${termOptionsHtml(DEFAULT_DAY_COUNT)}</select></div>
        </div>
        <button class="access-button" data-tone="primary" type="submit">${accessTexts.allow}</button>
        <p class="access-note" data-element="access-hint" id="access-hint">${accessTexts.familyNote}</p>
      </form>
      <p aria-live="polite" class="access-status" data-element="access-status" id="access-status"></p>
      <h3 class="access-subtitle" id="access-list-title">${accessTexts.list}</h3>
      <p class="access-note">${accessTexts.personNote}</p>
      <div data-element="access-emails">${messageHtml(accessTexts.loading)}</div>
    </div>`;
}

export function confirmationHtml(text: string): string {
  return `
    <div class="access-content">
      <h2 class="access-title" id="access-confirm-title">${accessTexts.block}</h2>
      <p class="access-note" id="access-confirm-text">${escapedHtml(text)}</p>
      <div class="access-actions">
        <button autofocus class="access-button" data-access-close data-tone="secondary" type="button">${accessTexts.cancel}</button>
        <button class="access-button" data-tone="danger" data-element="access-confirm" type="button">${accessTexts.confirm}</button>
      </div>
    </div>`;
}

export function emailListHtml(emails: ReadonlyArray<AccessEmail>): string {
  if (emails.length === 0) {
    return messageHtml(accessTexts.emptyList);
  }
  const items = emails.map((entry, index) => emailHtml(entry, String(index))).join('');
  return `<ul aria-labelledby="access-list-title" class="access-list">${items}</ul>`;
}

export function retryHtml(): string {
  return `<button class="access-button" data-access-retry data-tone="secondary" type="button">${accessTexts.retry}</button>`;
}

function additionHtml({ addedAt, addedBy }: AccessEmail): string | null {
  const date = instantOrNull(addedAt);
  if (date == null) {
    return null;
  }
  const author = addedBy == null ? '' : ` ${accessTexts.addedBy} ${escapedHtml(addedBy)}`;
  const day = date.toLocaleDateString(SITE_LANGUAGE);
  return `<span class="access-detail">${accessTexts.addedAt} ${day}${author}</span>`;
}

function emailHtml(entry: AccessEmail, row: string): string {
  const email = escapedHtml(entry.email);
  const address = `access-address-${row}`;
  const action = entry.isAdministrator
    ? ''
    : `<button aria-label="${escapedHtml(removeEmailText(entry.email))}" class="access-button" data-access-remove="${email}" data-tone="secondary" type="button">${accessTexts.remove}</button>`;
  const kind = entry.isAdministrator
    ? `<span class="access-badge">${accessTexts.administrator}</span>`
    : `<div class="access-select"><select aria-labelledby="access-kind-label ${address}" data-access-kind="${email}" id="access-kind-${row}">${kindOptionsHtml(entry.kind)}</select></div>`;
  const choice = isGuestKind(entry.kind)
    ? `<select aria-labelledby="access-term-label ${address}" data-access-term="${email}" id="access-term-${row}">${savedTermOptionsHtml(entry.expiresAt)}</select>`
    : `<select aria-labelledby="access-person-label ${address}" data-access-person="${email}" id="access-person-${row}">${personOptionsHtml(entry.personId)}</select>`;
  return `<li class="access-entry"><div class="access-about"><span class="access-address" id="${address}">${email}</span>${additionHtml(entry) ?? ''}</div>${kind}<div class="access-field" data-wide><span aria-hidden="true" class="access-label">${isGuestKind(entry.kind) ? accessTexts.term : accessTexts.person}</span><div class="access-select">${choice}</div></div>${action}</li>`;
}

function kindOptionsHtml(kind: AccessKind): string {
  return [AccessKind.FAMILY, AccessKind.GUEST]
    .map((value) => optionHtml(value, accessKindTexts[value], value === kind))
    .join('');
}

function optionHtml(value: string, text: string, isSelected: boolean): string {
  return `<option${isSelected ? ' selected' : ''} value="${escapedHtml(value)}">${escapedHtml(text)}</option>`;
}

function savedTermOptionsHtml(expiresAt: string | null): string {
  const end = instantOrNull(expiresAt);
  if (end == null) {
    return termOptionsHtml(null);
  }
  const day = end.toLocaleDateString(SITE_LANGUAGE);
  const saved = optionHtml(KEPT_TERM, savedTermText(day, end.getTime() <= Date.now()), true);
  const options = dayCounts.map((count) =>
    optionHtml(String(count), renewedTermText(count, count === 1), false),
  );
  return [saved, ...options, optionHtml('', accessTexts.openTerm, false)].join('');
}

function termOptionsHtml(dayCount: number | null): string {
  const options = dayCounts.map((count) =>
    optionHtml(String(count), termText(count, count === 1), count === dayCount),
  );
  return [...options, optionHtml('', accessTexts.openTerm, dayCount == null)].join('');
}

function personOptionsHtml(personId: string | null): string {
  const linked = findPerson(personId);
  const people = peopleWithAccess();
  const listed = linked == null || people.includes(linked) ? people : [linked, ...people];
  const options = listed.map(({ id, name }) => optionHtml(id, name, id === personId));
  const emptyText = linked == null ? accessTexts.choosePerson : accessTexts.nobody;
  return `<option value="">${emptyText}</option>${options.join('')}`;
}

function messageHtml(text: string): string {
  return `<p class="access-note">${text}</p>`;
}
