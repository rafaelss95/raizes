import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { DateMonth, DateRow } from '#source/client/family-dates/date-rows';
import type { DateFilter, DateTrust, Memory } from '#source/client/family-dates/family-dates';
import { dateRows, monthsOf } from '#source/client/family-dates/date-rows';
import {
  fullNames,
  memoryDateText,
  memorySentence,
} from '#source/client/family-dates/date-sentences';
import { DateGroup, datesOf, isOfToday, memoryKey } from '#source/client/family-dates/family-dates';
import { memoryLeadText, upcomingDayText } from '#source/client/texts/dates-texts';

const LINE_BREAK = '\n';

export function shownDates(now: Date, filter: DateFilter): ShownDates {
  const dates = datesOf(now, filter);
  const rows = dateRows(dates, now);
  const later = rows.filter((row) => !isOfToday(row));
  const isQuiet = later.length === rows.length;
  const [next = null, ...afterNext] = later;
  return {
    birthdays: dates.birthdays.filter((birthday) => isOfToday(birthday)),
    hasMissingDates: filter.group !== DateGroup.ANCESTORS,
    isQuiet,
    memories: dates.memories.flatMap((memory) => (isOfToday(memory) ? [cardOf(memory)] : [])),
    months: monthsOf(isQuiet ? afterNext : later, now),
    next: isQuiet && next != null ? nextCard(next) : null,
  };
}

function cardOf(memory: Memory): MemoryCard {
  const { kind, people, trust } = memory;
  const [personId = ''] = people;
  return {
    detail: [fullNames(people), memoryDateText(memory)].join(LINE_BREAK),
    key: memoryKey(memory),
    lead: memoryLeadText(kind),
    personId,
    title: memorySentence(memory),
    trust,
  };
}

function nextCard({ date, key, name, note, people, timeTexts, trust }: DateRow): MemoryCard {
  const [personId = ''] = people;
  return {
    detail: note,
    key,
    lead: upcomingDayText(date.getDate(), date.getMonth() + 1, timeTexts.join(' ')),
    personId,
    title: name,
    trust,
  };
}

export type MemoryCard = {
  detail: string;
  key: string;
  lead: string;
  personId: string;
  title: string;
  trust: DateTrust;
};

type ShownDates = {
  birthdays: ReadonlyArray<UpcomingBirthday>;
  hasMissingDates: boolean;
  isQuiet: boolean;
  memories: ReadonlyArray<MemoryCard>;
  months: ReadonlyArray<DateMonth>;
  next: MemoryCard | null;
};
