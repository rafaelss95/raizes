import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Memory } from '#source/client/family-dates/family-dates';
import type { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { currentViewerId, isViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel, kinshipWithName } from '#source/client/family/kinship';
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

const looseWords: ReadonlySet<string> = new Set([
  kinshipCopy.relative,
  kinshipCopy.relativeByMarriage,
]);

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
    return { label: '', possessive: null };
  }
  if (viewerId === id) {
    return { label: kinshipCopy.viewer, possessive: kinshipCopy.viewer.toLowerCase() };
  }
  const label = kinshipLabel(viewerId, id);
  const isLoose = looseWords.has(label) || kinshipCopy.hasBridge(label) || personOf(id).sex == null;
  return isLoose
    ? { label: kinshipWithName(viewerId, id), possessive: null }
    : { label, possessive: possessiveText(isFemale(id), label) };
}

function subjectOf(people: ReadonlyArray<string>): string {
  const [first = '', second] = people.toSorted(
    (one, other) => Number(isViewer(other)) - Number(isViewer(one)),
  );
  return second == null
    ? wordFor(first)
    : (coupleKinText(kinOf(first).label, kinOf(second).label) ??
        coupleText(wordFor(first), wordFor(second)));
}

function verbOf({ kind, people: [first = ''] }: ToldPeople): string {
  return byGender(first, memoryVerbs[kind]);
}

function wordFor(id: string): string {
  return kinOf(id).possessive ?? nameWithSurname(id);
}

type Kin = { label: string; possessive: string | null };

type PastDay = { day: number; month: number; year: number | null };

type PastFact = PastDay & ToldPeople;

type ToldPeople = { kind: FactKind; people: ReadonlyArray<string> };
