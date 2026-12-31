import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { DateRow } from '#source/client/family-dates/date-rows';
import type { DateFilter, FamilyDates, Memory } from '#source/client/family-dates/family-dates';
import { withoutBirthdayHtml } from '#source/client/birthdays/birthday-rows';
import { emptyListHtml, EmptyDrawing } from '#source/client/dialogs/empty-list';
import {
  birthdayNote,
  dateRows,
  monthsHtml,
  peopleNames,
  trustHtml,
} from '#source/client/family-dates/date-rows';
import {
  DateGroup,
  datesOf,
  DateTrust,
  isOfToday,
  knownKinds,
} from '#source/client/family-dates/family-dates';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { todayTitleText } from '#source/client/texts/birthdays-texts';
import {
  absenceText,
  agoText,
  coupleText,
  datesCopy,
  groupNames,
  kindNames,
  memoryNoteText,
  memoryVerbs,
  onThisDayText,
  trustText,
  upcomingDayText,
} from '#source/client/texts/dates-texts';

const groupOrder = [DateGroup.ALL, DateGroup.BIRTHDAYS, DateGroup.ANCESTORS];
const kindOrder = [FactKind.BIRTH, FactKind.MARRIAGE, FactKind.BAPTISM, FactKind.DEATH];

export function dateFiltersHtml(now: Date, { group, kind }: DateFilter): string {
  const known = knownKinds(now);
  const groups = groupOrder.map(
    (each) =>
      `<button type="button" data-date-group="${each}" aria-pressed="${each === group}">${groupNames[each]}</button>`,
  );
  const kinds = kindOrder.flatMap((each) =>
    known.has(each)
      ? [
          `<button type="button" data-date-kind="${each}" aria-pressed="${each === kind}">${kindNames[each]}</button>`,
        ]
      : [],
  );
  const chips =
    kinds.length === 0
      ? ''
      : `<div class="date-kinds" role="group" aria-label="${datesCopy.kindsLabel}">${kinds.join('')}</div>`;
  return `<div class="suggestion-tabs" role="group" aria-label="${datesCopy.groupsLabel}">${groups.join('')}</div>${chips}`;
}

export function datesHtml(now: Date, filter: DateFilter): string {
  const dates = datesOf(now, filter);
  const rows = dateRows(dates, now);
  const later = rows.filter((row) => !isOfToday(row));
  const isQuiet = later.length === rows.length;
  const [next = null, ...afterNext] = later;
  const hasBirthdays = filter.group !== DateGroup.ANCESTORS;
  return [
    isQuiet ? quietTodayHtml(now, filter, next) : todayHtml(now, dates),
    monthsHtml(isQuiet ? afterNext : later, now),
    hasBirthdays ? withoutBirthdayHtml() : null,
  ].join('');
}

function cardHtml({ detail, lead, personId, title, trust }: MemoryCard): string {
  return `<button class="memory" data-part="memory" type="button" data-go-to-person="${personId}"><em>${escapedHtml(lead)}</em><b>${escapedHtml(title)}</b><small>${escapedHtml(detail)}</small>${trustHtml(trust)}</button>`;
}

function figureHtml(birthday: UpcomingBirthday): string {
  const { id } = birthday.person;
  const name = nameWithSurname(id);
  const note = birthdayNote(birthday);
  const monogram = monogramHtml(id, 'larger');
  return `<button class="figure" data-part="figure" type="button" data-go-to-person="${id}">${monogram}<b class="figure-name">${escapedHtml(name)}</b><em class="figure-note">${escapedHtml(note)}</em></button>`;
}

function memoryHtml({ kind, people, place, trust, year }: Memory, now: Date): string {
  const [personId = ''] = people;
  const name = peopleNames(people);
  const isDeath = kind === FactKind.DEATH;
  const isCelebrated = !isDeath && trust === DateTrust.PROVEN;
  if (isCelebrated) {
    const ago = agoText(place, now.getFullYear() - year);
    return cardHtml({
      detail: withRoles(ago, people),
      lead: onThisDayText(year),
      personId,
      title: `${name} ${byGender(personId, memoryVerbs[kind])}`,
      trust,
    });
  }
  return cardHtml({
    detail: withRoles(`${memoryNoteText(kind, year, place)}.`, people),
    lead: isDeath ? datesCopy.inMemory : trustText(trust),
    personId,
    title: name,
    trust: isDeath ? trust : DateTrust.PROVEN,
  });
}

function nextHtml({ date, name, note, personId, timeUntil, trust }: DateRow): string {
  return cardHtml({
    detail: note,
    lead: upcomingDayText(date.getDate(), date.getMonth() + 1, timeUntil.join(' ')),
    personId,
    title: name,
    trust,
  });
}

function quietTodayHtml(now: Date, { group, kind }: DateFilter, next: DateRow | null): string {
  const absence = absenceText(group, kind);
  const empty = emptyListHtml({
    drawing: EmptyDrawing.CALENDAR,
    hint: next == null ? datesCopy.noneRecorded : datesCopy.nextOne,
    title: absence,
  });
  return `<section class="quiet today">${todayHeadingHtml(now)}${empty}${next == null ? '' : `<article class="memories">${nextHtml(next)}</article>`}</section>`;
}

function todayHeadingHtml(now: Date): string {
  return `<h3>${todayTitleText(now.getDate(), now.getMonth() + 1)}</h3>`;
}

function todayHtml(now: Date, { birthdays, memories }: FamilyDates): string {
  const figures = birthdays.flatMap((birthday) =>
    isOfToday(birthday) ? [figureHtml(birthday)] : [],
  );
  const cards = memories.flatMap((memory) => (isOfToday(memory) ? [memoryHtml(memory, now)] : []));
  const figuresHtml = figures.length === 0 ? '' : `<div class="figures">${figures.join('')}</div>`;
  return `<section class="today">${todayHeadingHtml(now)}${figuresHtml}<article class="memories">${cards.join('')}</article></section>`;
}

function withRoles(text: string, people: ReadonlyArray<string>): string {
  const [first, second] = people.flatMap((id) => roleInList(id) || []);
  if (first == null) {
    return text;
  }
  return `${text} ${second == null ? first : coupleText(first, second.toLowerCase())}.`;
}

type MemoryCard = {
  detail: string;
  lead: string;
  personId: string;
  title: string;
  trust: DateTrust;
};
