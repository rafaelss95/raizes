import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { DateMonth, DateRow } from '#source/client/family-dates/date-rows';
import type { DateFilter } from '#source/client/family-dates/family-dates';
import type { MemoryCard } from '#source/client/family-dates/shown-dates';
import type { ListSection } from '#source/client/windows/growing-list';
import { withoutBirthday } from '#source/client/birthdays/birthday-rows';
import { birthdaySentence } from '#source/client/family-dates/date-sentences';
import { birthdayKey, DateGroup, DateTrust } from '#source/client/family-dates/family-dates';
import { shownDates } from '#source/client/family-dates/shown-dates';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { todayTitleText } from '#source/client/texts/birthdays-texts';
import { absenceText, datesCopy, groupNames, trustText } from '#source/client/texts/dates-texts';
import { emptyListHtml, EmptyDrawing } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';

const groupOrder = [DateGroup.ALL, DateGroup.BIRTHDAYS, DateGroup.ANCESTORS];

export function dateGroupsHtml(chosen: DateGroup): string {
  const groups = groupOrder.map(
    (group) =>
      `<button class="suggestion-tab" type="button" data-date-group="${group}" aria-pressed="${group === chosen}">${groupNames[group]}</button>`,
  );
  return `<div class="suggestion-tabs" role="group" aria-label="${datesCopy.groupsLabel}">${groups.join('')}</div>`;
}

export function dateList(now: Date, filter: DateFilter): ReadonlyArray<ListSection> {
  const { birthdays, hasMissingDates, isQuiet, memories, months, next } = shownDates(now, filter);
  return [
    plainSection(
      isQuiet ? quietTodayHtml(now, filter, next) : todayHtml(now, { birthdays, memories }),
    ),
    months.map((month) => monthSection(month)),
    hasMissingDates ? withoutBirthday() : [],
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

function monthSection({ rows, title }: DateMonth): ListSection {
  return {
    closing: '</section>',
    opening: `<section class="month" data-rows><h3 class="month-title">${title}</h3>`,
    rows: rows.map((row) => (): string => rowHtml(row)),
  };
}

function openedDateHtml({ className, content, key, personId, trust }: OpenedDate): string {
  return `<div class="date-item"><button class="${className}" data-part="${className}" type="button" data-date="${escapedHtml(key)}" data-date-person="${personId}" data-trust="${trust}" aria-expanded="false">${content}</button><div class="date-details" hidden></div></div>`;
}

function peopleMonogramHtml(people: ReadonlyArray<string>): string {
  const [personId = '', partnerId] = people;
  const letters = people.map((id) => firstName(id).charAt(0)).join(' ');
  return partnerId == null ? monogramHtml(personId) : monogramHtml(personId, 'couple', letters);
}

function quietTodayHtml(now: Date, { group, kinds }: DateFilter, next: MemoryCard | null): string {
  const empty = emptyListHtml({
    drawing: EmptyDrawing.CALENDAR,
    hint: next == null ? datesCopy.noneRecorded : datesCopy.nextOne,
    title: absenceText(group, kinds),
  });
  return `<section class="quiet today">${todayHeadingHtml(now)}${empty}${next == null ? '' : `<article class="memories">${cardHtml(next)}</article>`}</section>`;
}

function rowHtml({ date, key, name, note, people, timeTexts, trust }: DateRow): string {
  const [personId = ''] = people;
  const times = timeTexts.map((part) => `<span class="remaining-part">${part}</span>`).join(' ');
  const content = `<span class="day">${date.getDate()}</span>${peopleMonogramHtml(people)}<span class="who"><b class="who-name">${escapedHtml(name)}</b><small class="who-detail">${escapedHtml(note)}</small>${trustHtml(trust)}</span><span class="remaining-time" data-part="remaining-time">${times}</span>`;
  return openedDateHtml({ className: 'birthday', content, key, personId, trust });
}

function todayHeadingHtml(now: Date): string {
  return `<h3 class="today-title">${todayTitleText(now.getDate(), now.getMonth() + 1)}</h3>`;
}

function todayHtml(now: Date, { birthdays, memories }: TodayDates): string {
  const figures = birthdays.map((birthday) => figureHtml(birthday)).join('');
  const figuresHtml = figures.length === 0 ? '' : `<div class="figures">${figures}</div>`;
  const cards = memories.map((memory) => cardHtml(memory)).join('');
  return `<section class="today">${todayHeadingHtml(now)}${figuresHtml}<article class="memories">${cards}</article></section>`;
}

function trustHtml(trust: DateTrust): string {
  const text = trustText(trust);
  return text.length === 0 ? '' : `<span class="date-trust">${text}</span>`;
}

type OpenedDate = {
  className: string;
  content: string;
  key: string;
  personId: string;
  trust: DateTrust;
};

type TodayDates = {
  birthdays: ReadonlyArray<UpcomingBirthday>;
  memories: ReadonlyArray<MemoryCard>;
};
