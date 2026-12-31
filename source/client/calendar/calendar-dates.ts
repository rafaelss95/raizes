import type { CalendarDay } from '#source/client/birthdays/upcoming-birthdays';
import type { AncestorFact, DateTrust } from '#source/client/family-dates/family-dates';
import { birthdayOf } from '#source/client/birthdays/upcoming-birthdays';
import { ancestorFacts } from '#source/client/family-dates/family-dates';
import { family } from '#source/client/family/family-store';
import { nameWithSurname } from '#source/client/family/names';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { trustText } from '#source/client/texts/dates-texts';
import { birthdayEventText, birthMemoryText, deathMemoryText } from '#source/copy';

export function birthdayDates(): ReadonlyArray<CalendarDate> {
  return family().people.flatMap((person) => {
    const birthday = birthdayOf(person);
    if (birthday == null) {
      return [];
    }
    const { day, month } = birthday;
    const { id } = person;
    return [
      {
        day,
        id: `birthday ${id}`,
        month,
        text: birthdayEventText(nameWithSurname(id)),
        year: null,
      },
    ];
  });
}

export function memoryDates(): ReadonlyArray<CalendarDate> {
  return ancestorFacts().flatMap((fact) => {
    const { day, kind, month, people, year } = fact;
    const text = memoryText(fact);
    return text == null ? [] : [{ day, id: [kind, ...people].join(' '), month, text, year }];
  });
}

function memoryText({ kind, people, trust, year }: AncestorFact): string | null {
  const [id = ''] = people;
  const note = trustNote(trust);
  switch (kind) {
    case FactKind.BAPTISM:
      return null;
    case FactKind.BIRTH:
      return `${birthMemoryText(nameWithSurname(id), year)}${note}`;
    case FactKind.DEATH:
      return `${deathMemoryText(nameWithSurname(id), year)}${note}`;
    case FactKind.MARRIAGE:
      return null;
  }
}

function trustNote(trust: DateTrust): string {
  const text = trustText(trust).toLowerCase();
  return text.length === 0 ? '' : ` (${text})`;
}

export type CalendarDate = CalendarDay & CalendarEvent;

type CalendarEvent = { id: string; text: string; year: number | null };
