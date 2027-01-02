import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import { dayText } from '#source/client/access/entry-moments';
import { findPerson } from '#source/client/family/family-store';
import { peopleWithAccess } from '#source/client/family/people-list';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  accessTexts,
  renewedTermText,
  savedTermText,
  termText,
} from '#source/client/texts/access-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';

export const DEFAULT_DAY_COUNT = 1;
export const KEPT_TERM = 'kept';
export const guestProfiles = [AccessProfile.GUEST] as const;
export const newProfiles = [AccessProfile.FAMILY, AccessProfile.GUEST] as const;
const DAYS_IN_LONG_WEEKEND = 3;
const DAYS_IN_WEEK = 7;
const dayCounts = [DEFAULT_DAY_COUNT, DAYS_IN_LONG_WEEKEND, DAYS_IN_WEEK] as const;

export function newTermOptions(): ReadonlyArray<AccessOption> {
  return dayCounts.map((count) => ({ text: termText(count, count === 1), value: String(count) }));
}

export function personOptions(
  personId: string | null,
  takenPersonIds: ReadonlySet<string>,
): ReadonlyArray<AccessOption> {
  const linked = findPerson(personId);
  const people = peopleWithAccess().filter(({ id }) => id === personId || !takenPersonIds.has(id));
  const listed = linked == null || people.includes(linked) ? people : [linked, ...people];
  const emptyText = linked == null ? accessTexts.choosePerson : accessTexts.nobody;
  return [
    { text: emptyText, value: '' },
    ...listed.map(({ id, name }) => ({ text: name, value: id })),
  ];
}

export function profileOptions(offered: ReadonlyArray<AccessProfile>): ReadonlyArray<AccessOption> {
  return offered.map((profile) => ({ text: accessProfileTexts[profile], value: profile }));
}

export function savedTermOptions(expiresAt: string | null): ReadonlyArray<AccessOption> {
  const end = instantOrNull(expiresAt);
  const savedText =
    end == null ? accessTexts.openTerm : savedTermText(dayText(end), end.getTime() <= Date.now());
  return [
    { text: savedText, value: KEPT_TERM },
    ...dayCounts.map((count) => ({
      text: renewedTermText(count, count === 1),
      value: String(count),
    })),
  ];
}

export type AccessOption = { text: string; value: string };
