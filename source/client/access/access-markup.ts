import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { AccessEmail } from '#source/client/access/access-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import {
  accessKindTexts,
  accessTexts,
  endsInText,
  inviteEndsInText,
  onlineCountText,
  onlineNoteText,
  renewedTermText,
  savedTermText,
  seenText,
  sessionEndsInText,
  termText,
} from '#source/client/texts/access-texts';
import { AccessKind, isGuestKind } from '#source/infrastructure/access-kind';
import { ONLINE_WINDOW_IN_MINUTES } from '#source/infrastructure/online-window';

export const ADMINISTRATOR_CHOICE = 'administrator';
export const DEFAULT_DAY_COUNT = 1;
export const KEPT_TERM = 'kept';
const SITE_LANGUAGE = 'pt-BR';
const DAYS_IN_LONG_WEEKEND = 3;
const DAYS_IN_WEEK = 7;
const dayCounts = [DEFAULT_DAY_COUNT, DAYS_IN_LONG_WEEKEND, DAYS_IN_WEEK] as const;
const BACK_ICON =
  '<svg aria-hidden="true" fill="none" height="20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="20"><path d="M15 5l-7 7 7 7" /></svg>';
const FORWARD_ICON =
  '<svg aria-hidden="true" class="access-chevron" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M9 5l7 7-7 7" /></svg>';

export function accessDialogHtml(): string {
  return `
    <div class="access-content">
      <div class="access-head">
        <div class="access-heading" data-element="access-heading">${titleHtml()}</div>
        <button aria-label="${accessTexts.close}" class="access-button" data-access-close data-label="${accessTexts.close}" data-shape="square" data-tone="secondary" type="button">
          <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p aria-live="polite" class="access-status" data-element="access-status" id="access-status"></p>
      <div class="access-body" data-element="access-body"></div>
      <div class="access-foot" data-element="access-foot"></div>
    </div>`;
}

export function addFootHtml(): string {
  return `<button class="access-button" data-tone="primary" form="access-form" type="submit">${accessTexts.allow}</button>`;
}

export function addFormHtml(takenPersonIds: ReadonlySet<string>): string {
  return `
    <form class="access-form" data-element="access-form" id="access-form" novalidate>
      <div class="access-field">
        <label class="access-label" for="access-email">${accessTexts.email}</label>
        <input aria-describedby="access-hint access-status" autocapitalize="none" autocomplete="off" class="access-input" data-element="access-email" id="access-email" inputmode="email" maxlength="254" name="email" placeholder="${accessTexts.emailPlaceholder}" spellcheck="false" type="email" />
      </div>
      ${fieldHtml('kind', accessTexts.kind, kindOptionsHtml(AccessKind.FAMILY))}
      ${fieldHtml('person', accessTexts.person, personOptionsHtml(null, takenPersonIds))}
      ${fieldHtml('term', accessTexts.term, newTermOptionsHtml(), true)}
      <p class="access-note" data-element="access-hint" id="access-hint">${accessTexts.familyNote}</p>
    </form>`;
}

export function confirmationHtml(title: string, text: string): string {
  return `
    <div class="access-content">
      <h2 class="access-title" id="access-confirm-title">${title}</h2>
      <p class="access-note" id="access-confirm-text">${escapedHtml(text)}</p>
      <div class="access-actions">
        <button autofocus class="access-button" data-access-close data-tone="secondary" type="button">${accessTexts.cancel}</button>
        <button class="access-button" data-tone="danger" data-element="access-confirm" type="button">${accessTexts.confirm}</button>
      </div>
    </div>`;
}

export function emailListHtml(emails: ReadonlyArray<AccessEmail>): string {
  const onlineCount = emails.filter(({ isOnline }) => isOnline).length;
  const rows = emails.map((entry) => rowHtml(entry)).join('');
  return emails.length === 0
    ? messageHtml(accessTexts.emptyList)
    : `<div class="access-summary"><p class="access-presence" data-online="${String(onlineCount > 0)}">${onlineCountText(onlineCount)}</p><p class="access-note">${onlineNoteText(ONLINE_WINDOW_IN_MINUTES)}</p></div><ul aria-label="${accessTexts.list}" class="access-list">${rows}</ul>`;
}

export function entryFootHtml({ isOwner }: AccessEmail): string {
  return isOwner
    ? ''
    : `<button class="access-button" data-access-remove data-tone="secondary" type="button">${accessTexts.block}</button>`;
}

export function entryHtml(entry: AccessEmail, takenPersonIds: ReadonlySet<string>): string {
  return `<dl class="access-facts">${factsHtml(entry)}</dl>${entryFieldsHtml(entry, takenPersonIds)}${calendarHtml(entry)}${additionHtml(entry) ?? ''}`;
}

export function listFootHtml(): string {
  return `<button class="access-button" data-access-add data-tone="primary" type="button">${accessTexts.allow}</button>`;
}

export function loadingHtml(): string {
  return messageHtml(accessTexts.loading);
}

export function nameOf({ email, personId }: AccessEmail): string {
  return findPerson(personId)?.name ?? email;
}

export function retryHtml(): string {
  return `<button class="access-button" data-access-retry data-tone="secondary" type="button">${accessTexts.retry}</button>`;
}

export function screenTitleHtml(title: string): string {
  return `<button aria-label="${accessTexts.back}" class="access-back" data-access-back type="button">${BACK_ICON}</button>${headingHtml(title)}`;
}

export function titleHtml(): string {
  return `${headingHtml(accessTexts.title)}${adminBadgeHtml(true)}`;
}

function additionHtml({ addedAt, addedBy }: AccessEmail): string | null {
  const date = instantOrNull(addedAt);
  if (date == null) {
    return null;
  }
  const author = addedBy == null ? '' : ` ${accessTexts.addedBy} ${escapedHtml(addedBy)}`;
  return `<p class="access-note">${accessTexts.addedAt} ${dayText(date)}${author}</p>`;
}

function calendarHtml({ hasCalendarLink }: AccessEmail): string {
  return hasCalendarLink
    ? `<div class="access-field"><span class="access-label">${accessTexts.calendar}</span><p class="access-note">${accessTexts.calendarNote}</p><button class="access-button" data-access-calendar data-tone="secondary" type="button">${accessTexts.cancelCalendar}</button></div>`
    : '';
}

function dayText(date: Date): string {
  return date.toLocaleDateString(SITE_LANGUAGE);
}

function detailTexts(entry: AccessEmail): ReadonlyArray<string> {
  const { expiresAt, kind, lastSeenAt, sessionEndsAt } = entry;
  const inviteLeft = timeLeft(expiresAt);
  const sessionLeft = timeLeft(sessionEndsAt) ?? 0;
  const hasEnded = inviteLeft != null && inviteLeft <= 0;
  const texts = [
    isGuestKind(kind) && inviteLeft != null && !hasEnded ? inviteEndsInText(inviteLeft) : '',
    hasEnded && lastSeenAt != null ? accessTexts.inviteEnded : '',
    sessionLeft > 0 ? sessionEndsInText(sessionLeft) : '',
  ];
  return texts.filter((text) => text.length > 0);
}

function entryFieldsHtml(entry: AccessEmail, takenPersonIds: ReadonlySet<string>): string {
  const { expiresAt, isAdministrator, isOwner, kind, personId } = entry;
  const person = `${fieldHtml('person', accessTexts.person, personOptionsHtml(personId, takenPersonIds))}<p class="access-note">${accessTexts.personNote}</p>`;
  if (isOwner) {
    return findPerson(personId) == null ? person : '';
  }
  const choice = isGuestKind(kind)
    ? fieldHtml('term', accessTexts.term, savedTermOptionsHtml(expiresAt))
    : person;
  const note = isAdministrator ? `<p class="access-note">${accessTexts.administratorNote}</p>` : '';
  const chosen = isAdministrator ? ADMINISTRATOR_CHOICE : kind;
  return `${fieldHtml('kind', accessTexts.kind, kindOptionsHtml(chosen, true))}${note}${choice}`;
}

function factHtml(name: string, text: string, isOnline = false): string {
  return `<div><dt>${name}</dt><dd${isOnline ? ' class="access-presence" data-online="true"' : ''}>${text}</dd></div>`;
}

function factsHtml(entry: AccessEmail): string {
  const { isOnline, isOwner, lastSeenAt, sessionEndsAt } = entry;
  const seenAt = instantOrNull(lastSeenAt);
  const sessionLeft = timeLeft(sessionEndsAt) ?? 0;
  const lastVisit = seenAt == null ? '' : seenText(timeSince(seenAt));
  const visit = isOnline ? accessTexts.online : lastVisit;
  return [
    factHtml(accessTexts.email, escapedHtml(entry.email)),
    isOwner
      ? factHtml(accessTexts.kind, accessTexts.owner)
      : factHtml(accessTexts.invite, inviteText(entry)),
    visit.length === 0 ? '' : factHtml(accessTexts.visit, visit, isOnline),
    factHtml(
      accessTexts.session,
      sessionLeft > 0 ? endsInText(sessionLeft) : accessTexts.closedSession,
    ),
  ].join('');
}

function fieldHtml(name: string, label: string, options: string, isHidden = false): string {
  const id = `access-${name}`;
  return `<div class="access-field" data-element="${id}-field"${isHidden ? ' hidden' : ''}><span class="access-label" id="${id}-label">${label}</span><div class="access-select"><select aria-labelledby="${id}-label" data-element="${id}" id="${id}">${options}</select></div></div>`;
}

function headingHtml(title: string): string {
  return `<h2 autofocus class="access-title" data-element="access-title" id="access-title" tabindex="-1">${escapedHtml(title)}</h2>`;
}

function inviteText({ expiresAt, kind, lastSeenAt }: AccessEmail): string {
  const left = timeLeft(expiresAt);
  const answer = lastSeenAt == null ? accessTexts.waiting : accessTexts.accepted;
  if (!isGuestKind(kind)) {
    return answer;
  } else if (left == null) {
    return `${answer}<br />${accessTexts.openTerm}`;
  }
  return `${answer}<br />${left > 0 ? endsInText(left) : accessTexts.inviteEnded}`;
}

function kindOption(kind: AccessKind): KindOption {
  return { text: accessKindTexts[kind], value: kind };
}

function kindOptionsHtml(chosen: string, hasAdministrator = false): string {
  const administrator = { text: accessTexts.administrator, value: ADMINISTRATOR_CHOICE };
  const options: ReadonlyArray<KindOption> = [
    kindOption(AccessKind.FAMILY),
    hasAdministrator ? administrator : [],
    kindOption(AccessKind.GUEST),
  ].flat();
  return options.map(({ text, value }) => optionHtml(value, text, value === chosen)).join('');
}

function messageHtml(text: string): string {
  return `<p class="access-note">${text}</p>`;
}

function newTermOptionsHtml(): string {
  return dayCounts
    .map((count) =>
      optionHtml(String(count), termText(count, count === 1), count === DEFAULT_DAY_COUNT),
    )
    .join('');
}

function optionHtml(value: string, text: string, isSelected: boolean): string {
  return `<option${isSelected ? ' selected' : ''} value="${escapedHtml(value)}">${escapedHtml(text)}</option>`;
}

function personOptionsHtml(personId: string | null, takenPersonIds: ReadonlySet<string>): string {
  const linked = findPerson(personId);
  const people = peopleWithAccess().filter(({ id }) => id === personId || !takenPersonIds.has(id));
  const listed = linked == null || people.includes(linked) ? people : [linked, ...people];
  const options = listed.map(({ id, name }) => optionHtml(id, name, id === personId));
  const emptyText = linked == null ? accessTexts.choosePerson : accessTexts.nobody;
  return `<option value="">${emptyText}</option>${options.join('')}`;
}

function presenceText({ expiresAt, isOnline, lastSeenAt }: AccessEmail): string {
  const seenAt = instantOrNull(lastSeenAt);
  if (isOnline) {
    return accessTexts.online;
  } else if (seenAt != null) {
    return seenText(timeSince(seenAt));
  }
  return (timeLeft(expiresAt) ?? 1) > 0 ? accessTexts.pendingInvite : accessTexts.inviteEnded;
}

function rowHtml(entry: AccessEmail): string {
  const { email, id, isAdministrator, isOnline, isOwner, kind } = entry;
  const name = nameOf(entry);
  const address = name === email ? '' : `<span class="access-detail">${escapedHtml(email)}</span>`;
  const roleText = isOwner ? accessTexts.owner : accessTexts.administrator;
  const kindText = isAdministrator ? roleText : accessKindTexts[kind];
  const details = detailTexts(entry).map((text) => `<span class="access-detail">${text}</span>`);
  return `<li><button class="access-row" data-access-open="${escapedHtml(id)}" id="access-row-${escapedHtml(id)}" type="button"><span class="access-about"><span class="access-name">${escapedHtml(name)}</span>${address}<span class="access-presence" data-online="${String(isOnline)}">${presenceText(entry)}</span>${details.join('')}</span><span class="access-badge" data-kind="${isAdministrator ? 'administrator' : kind}">${kindText}</span>${FORWARD_ICON}</button></li>`;
}

function savedTermOptionsHtml(expiresAt: string | null): string {
  const end = instantOrNull(expiresAt);
  const savedText =
    end == null ? accessTexts.openTerm : savedTermText(dayText(end), end.getTime() <= Date.now());
  const options = dayCounts.map((count) =>
    optionHtml(String(count), renewedTermText(count, count === 1), false),
  );
  return [optionHtml(KEPT_TERM, savedText, true), ...options].join('');
}

function timeLeft(text: string | null): number | null {
  const end = instantOrNull(text);
  return end == null ? null : end.getTime() - Date.now();
}

function timeSince(date: Date): number {
  return Math.max(0, Date.now() - date.getTime());
}

type KindOption = { text: string; value: string };
