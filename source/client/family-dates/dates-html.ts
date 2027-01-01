import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { DateRow } from '#source/client/family-dates/date-rows';
import type { DateFilter, FamilyDates, Memory } from '#source/client/family-dates/family-dates';
import type { ListSection } from '#source/client/windows/growing-list';
import { withoutBirthday } from '#source/client/birthdays/birthday-rows';
import {
  dateRows,
  monthList,
  openedDateHtml,
  trustHtml,
} from '#source/client/family-dates/date-rows';
import {
  birthdaySentence,
  fullNames,
  memoryDateText,
  memorySentence,
} from '#source/client/family-dates/date-sentences';
import {
  birthdayKey,
  DateGroup,
  datesOf,
  DateTrust,
  isOfToday,
  memoryKey,
} from '#source/client/family-dates/family-dates';
import { monogramHtml } from '#source/client/family/monogram';
import { escapedHtml } from '#source/client/page/dom';
import { todayTitleText } from '#source/client/texts/birthdays-texts';
import {
  absenceText,
  datesCopy,
  groupNames,
  memoryLeadText,
  upcomingDayText,
} from '#source/client/texts/dates-texts';
import { emptyListHtml, EmptyDrawing } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';

const LINE_BREAK = '\n';
const groupOrder = [DateGroup.ALL, DateGroup.BIRTHDAYS, DateGroup.ANCESTORS];

export function dateGroupsHtml(chosen: DateGroup): string {
  const groups = groupOrder.map(
    (group) =>
      `<button class="suggestion-tab" type="button" data-date-group="${group}" aria-pressed="${group === chosen}">${groupNames[group]}</button>`,
  );
  return `<div class="suggestion-tabs" role="group" aria-label="${datesCopy.groupsLabel}">${groups.join('')}</div>`;
}

export function dateList(now: Date, filter: DateFilter): ReadonlyArray<ListSection> {
  const dates = datesOf(now, filter);
  const rows = dateRows(dates, now);
  const later = rows.filter((row) => !isOfToday(row));
  const isQuiet = later.length === rows.length;
  const [next = null, ...afterNext] = later;
  const hasBirthdays = filter.group !== DateGroup.ANCESTORS;
  return [
    plainSection(isQuiet ? quietTodayHtml(now, filter, next) : todayHtml(now, dates)),
    monthList(isQuiet ? afterNext : later, now),
    hasBirthdays ? withoutBirthday() : [],
  ].flat();
}

function cardHtml({ detail, key, lead, personId, title, trust }: MemoryCard): string {
  const leadHtml = lead.length === 0 ? '' : `<em class="memory-lead">${escapedHtml(lead)}</em>`;
  const content = `${leadHtml}<b class="memory-title">${escapedHtml(title)}</b><small class="memory-detail">${escapedHtml(detail)}</small>${trustHtml(trust)}`;
  return openedDateHtml({ className: 'memory', content, key, personId, trust });
}

function figureHtml(birthday: UpcomingBirthday): string {
  const { id, name } = birthday.person;
  const content = `${monogramHtml(id, 'larger')}<b class="figure-name">${escapedHtml(birthdaySentence(birthday))}</b><em class="figure-note">${escapedHtml(name)}</em>`;
  return openedDateHtml({
    className: 'figure',
    content,
    key: birthdayKey(birthday),
    personId: id,
    trust: DateTrust.PROVEN,
  });
}

function memoryHtml(memory: Memory): string {
  const { kind, people, trust } = memory;
  const [personId = ''] = people;
  return cardHtml({
    detail: [fullNames(people), memoryDateText(memory)].join(LINE_BREAK),
    key: memoryKey(memory),
    lead: memoryLeadText(kind),
    personId,
    title: memorySentence(memory),
    trust,
  });
}

function nextHtml({ date, key, name, note, personId, timeTexts, trust }: DateRow): string {
  return cardHtml({
    detail: note,
    key,
    lead: upcomingDayText(date.getDate(), date.getMonth() + 1, timeTexts.join(' ')),
    personId,
    title: name,
    trust,
  });
}

function quietTodayHtml(now: Date, { group, kinds }: DateFilter, next: DateRow | null): string {
  const absence = absenceText(group, kinds);
  const empty = emptyListHtml({
    drawing: EmptyDrawing.CALENDAR,
    hint: next == null ? datesCopy.noneRecorded : datesCopy.nextOne,
    title: absence,
  });
  return `<section class="quiet today">${todayHeadingHtml(now)}${empty}${next == null ? '' : `<article class="memories">${nextHtml(next)}</article>`}</section>`;
}

function todayHeadingHtml(now: Date): string {
  return `<h3 class="today-title">${todayTitleText(now.getDate(), now.getMonth() + 1)}</h3>`;
}

function todayHtml(now: Date, { birthdays, memories }: FamilyDates): string {
  const figures = birthdays.flatMap((birthday) =>
    isOfToday(birthday) ? [figureHtml(birthday)] : [],
  );
  const cards = memories.flatMap((memory) => (isOfToday(memory) ? [memoryHtml(memory)] : []));
  const figuresHtml = figures.length === 0 ? '' : `<div class="figures">${figures.join('')}</div>`;
  return `<section class="today">${todayHeadingHtml(now)}${figuresHtml}<article class="memories">${cards.join('')}</article></section>`;
}

type MemoryCard = {
  detail: string;
  key: string;
  lead: string;
  personId: string;
  title: string;
  trust: DateTrust;
};
