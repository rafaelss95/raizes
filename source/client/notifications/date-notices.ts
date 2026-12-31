import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Memory } from '#source/client/family-dates/family-dates';
import { currentViewerId, isViewer } from '#source/client/app/viewer';
import { brazilianDay, brazilianDayKey } from '#source/client/family-dates/brazilian-day';
import { datesOf, everyDate, isOfToday } from '#source/client/family-dates/family-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel, kinshipWithName } from '#source/client/family/kinship';
import { nameWithSurname } from '#source/client/family/names';
import { isFemale } from '#source/client/family/relatives';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  anniversaryText,
  birthdayText,
  dateNoticesTexts,
  deathText,
  memoryText,
  possessiveText,
  sentencesText,
  turningText,
} from '#source/client/texts/date-notices-texts';
import { coupleText, trustText } from '#source/client/texts/dates-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';

const BIRTHDAY_NAME = 'birthday';
const CENTURY = 100;
const DAY_SEPARATOR = '-';
const HALF_CENTURY = 50;
const YEARS_IN_DECADE = 10;
const looseWords: ReadonlySet<string> = new Set([
  kinshipCopy.relative,
  kinshipCopy.relativeByMarriage,
]);

export function dateNotices(now: Date): ReadonlyArray<DateNotice> {
  const { birthdays, memories } = datesOf(brazilianDay(now), everyDate);
  const day = brazilianDayKey(now).replaceAll(DAY_SEPARATOR, '');
  return [
    birthdays.flatMap((birthday) =>
      isOfToday(birthday) && birthday.person.isPlaceholder !== true
        ? [birthdayNotice(birthday, day)]
        : [],
    ),
    memories.flatMap((memory) =>
      isOfToday(memory) && isWorthTelling(memory) ? [memoryNotice(memory, day)] : [],
    ),
  ].flat();
}

function birthdayNotice({ age, person }: UpcomingBirthday, day: string): DateNotice {
  const { id, name } = person;
  const shared = { id: [day, BIRTHDAY_NAME, id].join(DAY_SEPARATOR), people: [id] };
  if (isViewer(id)) {
    const { ownBirthday, ownBirthdayDetail } = dateNoticesTexts;
    return { ...shared, detail: ownBirthdayDetail, title: ownBirthday };
  }
  const { label, possessive } = kinOf(id);
  const sentences =
    age == null || age === 0
      ? [possessive ?? label]
      : [possessive == null ? label : '', turningText(age, possessive ?? '')];
  return { ...shared, detail: sentencesText(sentences), title: birthdayText(name) };
}

function coupleTexts(first: string, second: string, yearCount: number): MemoryTexts {
  const [ofFirst, ofSecond] = [kinOf(first).possessive, kinOf(second).possessive];
  const names = coupleText(nameWithSurname(first), nameWithSurname(second));
  return {
    detail: ofFirst == null || ofSecond == null ? [] : [coupleText(ofFirst, ofSecond)],
    title: anniversaryText(yearCount, names, FactKind.MARRIAGE),
  };
}

function isRound(yearCount: number): boolean {
  const step = yearCount <= CENTURY ? YEARS_IN_DECADE : HALF_CENTURY;
  return yearCount > 0 && yearCount % step === 0;
}

function isWorthTelling({ date, kind, people, year }: Memory): boolean {
  const yearCount = date.getFullYear() - year;
  if (people.some((id) => personOf(id).isDeceased !== true)) {
    return false;
  }
  switch (kind) {
    case FactKind.BAPTISM:
      return false;
    case FactKind.BIRTH:
      return isRound(yearCount);
    case FactKind.DEATH:
      return yearCount === 1 || isRound(yearCount);
    case FactKind.MARRIAGE:
      return isRound(yearCount);
  }
}

function kinOf(id: string): Kin {
  const viewerId = currentViewerId();
  if (viewerId == null) {
    return { label: '', possessive: null };
  }
  const label = kinshipLabel(viewerId, id);
  const isLoose = looseWords.has(label) || kinshipCopy.hasBridge(label) || personOf(id).sex == null;
  return {
    label: kinshipWithName(viewerId, id),
    possessive: isLoose ? null : possessiveText(isFemale(id), label),
  };
}

function memoryNotice(memory: Memory, day: string): DateNotice {
  const { date, kind, people, trust, year } = memory;
  const id = [day, kind, people.at(0) ?? ''].join(DAY_SEPARATOR);
  const yearCount = date.getFullYear() - year;
  const { detail, title } = memoryTexts(kind, people, yearCount);
  return { detail: sentencesText([...detail, trustText(trust)]), id, people, title };
}

function memoryTexts(
  kind: FactKind,
  people: ReadonlyArray<string>,
  yearCount: number,
): MemoryTexts {
  const [first = '', second = ''] = people;
  const { label, possessive } = kinOf(first);
  const { name } = personOf(first);
  switch (kind) {
    case FactKind.BAPTISM:
    case FactKind.BIRTH:
      return {
        detail: [possessive == null ? label : name],
        title: anniversaryText(yearCount, possessive ?? name, kind),
      };
    case FactKind.DEATH:
      return {
        detail:
          possessive == null
            ? [label, deathText(yearCount)]
            : [anniversaryText(yearCount, possessive, kind)],
        title: memoryText(name),
      };
    case FactKind.MARRIAGE:
      return coupleTexts(first, second, yearCount);
  }
}

export type DateNotice = {
  detail: string;
  id: string;
  people: ReadonlyArray<string>;
  title: string;
};

type Kin = { label: string; possessive: string | null };

type MemoryTexts = { detail: ReadonlyArray<string>; title: string };
