import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { AccessEmail, NewAccess, SentTerm } from '#source/client/access/access-client';
import type { AccessVisit } from '#source/client/access/access-state';
import {
  allowEmail,
  blockEmail,
  cancelCalendarLink,
  changeAccess,
  changeBranches,
  linkPerson,
} from '#source/client/access/access-client';
import { DEFAULT_DAY_COUNT, KEPT_TERM } from '#source/client/access/access-options';
import { LIST_SCREEN, NEW_SCREEN } from '#source/client/access/access-places';
import {
  changeVisit,
  goTo,
  run,
  shownScreen,
  showStatus,
} from '#source/client/access/access-visit';
import { branchesAfterSwitch, branchNamesText } from '#source/client/access/branch-switches';
import { nameOf } from '#source/client/access/entry-name';
import { StatusTone } from '#source/client/design-system/settings-window';
import { accessAnswerTexts } from '#source/client/texts/access-role-texts';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  branchesChangedText,
  canceledCalendarText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import {
  AccessProfile,
  givenProfileOrNull,
  isGuestProfile,
} from '#source/infrastructure/access-profile';

export enum EmailAnswer {
  ADDED = 'added',
  REFUSED = 'refused',
  WAITING = 'waiting',
}

export function addEmail(
  visit: AccessVisit,
  { access, email }: SentEmail,
  onAnswer: (answer: EmailAnswer) => void,
): void {
  run(visit, accessTexts.saving, async () => {
    onAnswer(EmailAnswer.WAITING);
    const { entry, failure } = await allowEmail(email, access);
    if (failure != null || entry == null) {
      onAnswer(EmailAnswer.REFUSED);
      showStatus(visit, failure ?? accessAnswerTexts.failure, StatusTone.FAILURE);
      return;
    }
    onAnswer(EmailAnswer.ADDED);
    keepEntry(visit, { ...entry, addedAt: new Date().toISOString() });
    if (shownScreen() === NEW_SCREEN) {
      goTo(visit, LIST_SCREEN);
    }
    showStatus(visit, accessTexts.allowed, StatusTone.SUCCESS);
  });
}

export function cancelCalendar(visit: AccessVisit, entry: AccessEmail): void {
  run(visit, accessTexts.saving, async () => {
    const failure = await cancelCalendarLink(entry.email);
    const text = canceledCalendarText(nameOf(entry));
    finishChange(visit, { ...entry, hasCalendarLink: false }, { failure, text });
  });
}

export function chosenPersonId(value: string): string | null {
  return value.length === 0 ? null : value;
}

export function removeEmail(visit: AccessVisit, { email, id }: AccessEmail): void {
  run(visit, accessTexts.saving, async () => {
    const failure = await blockEmail(email);
    if (failure != null) {
      showStatus(visit, failure, StatusTone.FAILURE);
      return;
    }
    const { emails } = visit.current();
    changeVisit(visit, { emails: new Map([...emails].filter(([key]) => key !== id)) });
    if (shownScreen() === id) {
      goTo(visit, LIST_SCREEN);
    }
    showStatus(visit, blockedEmailText(email), StatusTone.SUCCESS);
  });
}

export function savePerson(visit: AccessVisit, entry: AccessEmail, value: string): void {
  const personId = chosenPersonId(value);
  run(visit, accessTexts.saving, async () => {
    const failure = await linkPerson(entry.email, personId);
    const text = linkedPersonText(entry.email, personId != null);
    finishChange(visit, { ...entry, personId }, { failure, text });
  });
}

export function saveProfile(visit: AccessVisit, entry: AccessEmail, value: string): void {
  const profile = givenProfileOrNull(value);
  if (profile != null) {
    const dayCount = isGuestProfile(profile) ? DEFAULT_DAY_COUNT : null;
    changeTerm(visit, entry, { dayCount, profile });
  }
}

export function saveTerm(visit: AccessVisit, entry: AccessEmail, value: string): void {
  if (value !== KEPT_TERM) {
    changeTerm(visit, entry, { dayCount: numberFrom(value), profile: AccessProfile.GUEST });
  }
}

export function switchBranch(
  visit: AccessVisit,
  entry: AccessEmail,
  { id, isOn }: BranchChoice,
): void {
  const branches = branchesAfterSwitch(entry, id, isOn);
  run(visit, accessTexts.saving, async () => {
    const failure = await changeBranches(entry.email, branches);
    const text = branchesChangedText(nameOf(entry), branchNamesText(branches));
    finishChange(visit, { ...entry, branches }, { failure, text });
  });
}

function changeTerm(visit: AccessVisit, entry: AccessEmail, access: SentTerm): void {
  run(visit, accessTexts.saving, async () => {
    const { expiresAt, failure } = await changeAccess(entry.email, access);
    const { profile } = access;
    const isGuest = isGuestProfile(profile);
    finishChange(
      visit,
      {
        ...entry,
        branches: [],
        expiresAt,
        hasCalendarLink: entry.hasCalendarLink && !isGuest,
        personId: isGuest ? null : entry.personId,
        profile,
      },
      { failure, text: accessChangedText(nameOf(entry), profile) },
    );
  });
}

function finishChange(
  visit: AccessVisit,
  entry: AccessEmail,
  { failure, text }: ChangeAnswer,
): void {
  if (failure == null) {
    keepEntry(visit, entry);
  }
  showStatus(visit, failure ?? text, failure == null ? StatusTone.SUCCESS : StatusTone.FAILURE);
}

function keepEntry(visit: AccessVisit, entry: AccessEmail): void {
  const { emails } = visit.current();
  changeVisit(visit, { emails: new Map(emails).set(entry.id, entry) });
}

type BranchChoice = { id: string; isOn: boolean };

type ChangeAnswer = { failure: string | null; text: string };

type SentEmail = { access: NewAccess; email: string };
