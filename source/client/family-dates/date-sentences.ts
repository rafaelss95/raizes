import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Memory } from '#source/client/family-dates/family-dates';
import type { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import type { Kinship } from '#source/client/texts/kinship-words';
import { currentViewerId, isViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { kinshipOf, kinshipWithName } from '#source/client/family/kinship';
import { nameWithSurname } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import {
  birthdayOfText,
  coupleKinText,
  factSentenceText,
  fullDateText,
  happenedText,
  onThisDaySentence,
  possessiveText,
  turningSentence,
} from '#source/client/texts/date-sentences-texts';
import { coupleText, datesCopy, memoryVerbs } from '#source/client/texts/dates-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle } from '#source/client/texts/kinship-words';

export function birthdaySentence({ age, person }: UpcomingBirthday): string {
  const { id } = person;
  if (isViewer(id)) {
    return datesCopy.ownBirthday;
  }
  const { possessive } = kinOf(id);
  const subject = possessive ?? nameWithSurname(id);
  return age == null || age === 0
    ? birthdayOfText(subject, isFemale(id), possessive != null)
    : turningSentence(subject, age);
}

export function fullNames(people: ReadonlyArray<string>): string {
  const [first = '', second] = people.map((id) => personOf(id).name);
  return second == null ? first : coupleText(first, second);
}

export function looseKinship(id: string): string {
  const { label, possessive } = kinOf(id);
  return possessive == null ? label : '';
}

export function memoryDateText({ day, month, place, year }: Memory): string {
  return happenedText(fullDateText(day, month, year), place);
}

export function memorySentence(memory: Memory): string {
  const { date, people, year } = memory;
  return onThisDaySentence(subjectOf(people), verbOf(memory), date.getFullYear() - year);
}

export function pastSentence({ day, kind, month, people, year }: PastFact): string {
  const verb = year == null ? datesCopy.birthdayVerb : verbOf({ kind, people });
  return factSentenceText(subjectOf(people), verb, fullDateText(day, month, year));
}

function kinOf(id: string): Kin {
  const viewerId = currentViewerId();
  if (viewerId == null) {
    return { kinship: null, label: '', possessive: null };
  }
  const kinship = kinshipOf(viewerId, id);
  if (viewerId === id) {
    return { kinship, label: kinshipTitle(kinship), possessive: kinshipCopy.viewer };
  }
  const isLoose =
    !kinshipCopy.isNamed(kinship) || kinshipCopy.hasBridge(kinship) || personOf(id).sex == null;
  return isLoose
    ? { kinship, label: kinshipWithName(viewerId, id), possessive: null }
    : { kinship, label: kinshipTitle(kinship), possessive: possessiveText(isFemale(id), kinship) };
}

function subjectOf(people: ReadonlyArray<string>): string {
  const [first = '', second] = people.toSorted(
    (one, other) => Number(isViewer(other)) - Number(isViewer(one)),
  );
  return second == null
    ? wordFor(first)
    : (coupleKinText(kinOf(first).kinship, kinOf(second).kinship) ??
        coupleText(wordFor(first), wordFor(second)));
}

function verbOf({ kind, people: [first = ''] }: ToldPeople): string {
  const verb = memoryVerbs[kind];
  return typeof verb === 'string' ? verb : byGender(first, verb);
}

function wordFor(id: string): string {
  return kinOf(id).possessive ?? nameWithSurname(id);
}

type Kin = { kinship: Kinship | null; label: string; possessive: string | null };

type PastDay = { day: number; month: number; year: number | null };

type PastFact = PastDay & ToldPeople;

type ToldPeople = { kind: FactKind; people: ReadonlyArray<string> };
