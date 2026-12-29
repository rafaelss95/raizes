import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { AccessEmail } from '#source/client/access/access-client';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import { accessTexts, personOfEmailText, removeEmailText } from '#source/client/texts/access-texts';

const SITE_LANGUAGE = 'pt-BR';

export function accessDialogHtml(): string {
  return `
    <div class="access-content">
      <div class="access-head">
        <h2 autofocus class="access-title" data-element="access-title" id="access-title" tabindex="-1">${accessTexts.title}</h2>
        <button aria-label="${accessTexts.close}" class="access-button" data-access-close data-shape="square" data-tone="secondary" type="button">
          <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p class="access-note" id="access-note">${accessTexts.note}</p>
      <form class="access-form" data-element="access-form" novalidate>
        <label class="access-label" for="access-email">${accessTexts.email}</label>
        <input aria-describedby="access-hint access-status" autocapitalize="none" autocomplete="off" class="access-input" data-element="access-email" id="access-email" inputmode="email" maxlength="254" name="email" placeholder="${accessTexts.emailPlaceholder}" spellcheck="false" type="email" />
        <label class="access-label" for="access-person">${accessTexts.person}</label>
        <div class="access-row">
          <select class="access-input" data-element="access-person" id="access-person">${personOptionsHtml(null)}</select>
          <button class="access-button" data-tone="primary" type="submit">${accessTexts.allow}</button>
        </div>
        <p class="access-note" id="access-hint">${accessTexts.emailHint} ${accessTexts.allowNote} ${accessTexts.personNote}</p>
      </form>
      <p aria-live="polite" class="access-status" data-element="access-status" id="access-status"></p>
      <h3 class="access-subtitle" id="access-list-title">${accessTexts.list}</h3>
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
  const items = emails.map((entry) => emailHtml(entry)).join('');
  return `<ul aria-labelledby="access-list-title" class="access-list">${items}</ul>`;
}

export function retryHtml(): string {
  return `<button class="access-button" data-tone="secondary" type="button">${accessTexts.retry}</button>`;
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

function emailHtml(entry: AccessEmail): string {
  const email = escapedHtml(entry.email);
  const action = entry.isAdministrator
    ? `<span class="access-badge">${accessTexts.administrator}</span>`
    : `<button aria-label="${escapedHtml(removeEmailText(entry.email))}" class="access-button" data-access-remove="${email}" data-tone="secondary" type="button">${accessTexts.remove}</button>`;
  const person = `<select aria-label="${escapedHtml(personOfEmailText(entry.email))}" class="access-input" data-access-person="${email}">${personOptionsHtml(entry.personId)}</select>`;
  return `<li class="access-entry"><div class="access-person"><span class="access-address">${email}</span>${additionHtml(entry) ?? ''}${person}</div>${action}</li>`;
}

function personOptionsHtml(personId: string | null): string {
  const linked = findPerson(personId);
  const people = peopleWithAccess();
  const listed = linked == null || people.includes(linked) ? people : [linked, ...people];
  const options = listed.map(
    ({ id, name }) =>
      `<option${id === personId ? ' selected' : ''} value="${escapedHtml(id)}">${escapedHtml(name)}</option>`,
  );
  return `<option value="">${accessTexts.nobody}</option>${options.join('')}`;
}

function messageHtml(text: string): string {
  return `<p class="access-note">${text}</p>`;
}
