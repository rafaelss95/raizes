import type { FamilyDocument } from '#source/client/family/family-types';
import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import { isViewer } from '#source/client/app/viewer';
import { familySide } from '#source/client/family/family-side';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { byGender } from '#source/client/family/relatives';
import { collectFacts, FactKind } from '#source/client/scenes/timeline/timeline-facts';
import {
  diedText,
  documentTitlePatterns,
  factDateText,
  timelineCopy,
} from '#source/client/texts/timeline-texts';

const LONG_SILENCE_IN_YEARS = 8;

export function timelineYearList(): TimelineYears {
  const facts = collectFacts();
  const years = [...groupedBy(facts, ({ year }) => year)];
  const datedPeople = new Set(facts.flatMap(({ people }) => people));
  return {
    undatedCount: family().people.length - datedPeople.size,
    years: years.map(([year, factsOfYear], index) => {
      const [before = year] = years[index - 1] ?? [];
      const passedCount = year - before;
      return {
        facts: factsOfYear,
        gap: index === 0 ? 0 : Math.round(Math.min(150, 26 + passedCount * 5)),
        passedCount: passedCount >= LONG_SILENCE_IN_YEARS ? passedCount : null,
        year,
      };
    }),
  };
}

export function shownFact(fact: Fact, before: Fact | null): ShownFact {
  const { day, kind, month, people } = fact;
  const [personId = ''] = people;
  return {
    details: detailsOf(fact),
    documentId: documentOf(fact)?.id ?? null,
    isOfViewer: kind === FactKind.BIRTH && isViewer(personId),
    isSameDay: before != null && day > 0 && before.day === day && before.month === month,
    kind,
    names: namesOf(fact),
    people,
    personId,
    side: familySide(personId) ?? 'root',
    verb: verbOf(fact),
  };
}

function detailsOf({
  day,
  isApproximate,
  kind,
  month,
  people,
  place,
}: Fact): ReadonlyArray<string> {
  const [id = ''] = people;
  const approximate = isApproximate ? timelineCopy.approximateYear : '';
  const date = month === 0 ? approximate : factDateText(day, month);
  const role = kind === FactKind.MARRIAGE || isViewer(id) ? '' : roleInList(id);
  return [date, place, role].filter((part) => part.length > 0);
}

function documentOf({ kind, people }: Fact): FamilyDocument | null {
  if (kind !== FactKind.BAPTISM && kind !== FactKind.MARRIAGE) {
    return null;
  }
  const title = documentTitlePatterns[kind];
  const { documents } = family();
  return (
    documents.find(
      (document) =>
        title.test(document.title) && people.every((id) => document.people.includes(id)),
    ) ?? null
  );
}

function namesOf({ kind, people }: Fact): ReadonlyArray<string> {
  const [id = ''] = people;
  switch (kind) {
    case FactKind.BAPTISM:
    case FactKind.BIRTH:
    case FactKind.DEATH:
      return [isViewer(id) ? timelineCopy.you : nameWithSurname(id)];
    case FactKind.MARRIAGE:
      return people.map((person) => nameWithSurname(person));
  }
}

function verbOf({ age, kind, people }: Fact): string {
  const [id = ''] = people;
  switch (kind) {
    case FactKind.BAPTISM:
      return byGender(id, timelineCopy.baptized);
    case FactKind.BIRTH:
      return timelineCopy.wasBorn;
    case FactKind.DEATH:
      return diedText(age);
    case FactKind.MARRIAGE:
      return timelineCopy.married;
  }
}

export type ShownFact = {
  details: ReadonlyArray<string>;
  documentId: string | null;
  isOfViewer: boolean;
  isSameDay: boolean;
  kind: FactKind;
  names: ReadonlyArray<string>;
  people: ReadonlyArray<string>;
  personId: string;
  side: string;
  verb: string;
};

export type TimelineYear = {
  facts: ReadonlyArray<Fact>;
  gap: number;
  passedCount: number | null;
  year: number;
};

type TimelineYears = { undatedCount: number; years: ReadonlyArray<TimelineYear> };
