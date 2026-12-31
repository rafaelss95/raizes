import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { AlertSide } from '#source/client/tree-watch/alert-types';
import type { DateRange } from '#source/client/tree-watch/date-range';
import { LifeFact, SubjectKind } from '#source/client/family/family-types';
import { SideKind } from '#source/client/tree-watch/alert-types';
import { overlaps, rangeIn, yearsBetween } from '#source/client/tree-watch/date-range';

const DAYS_IN_YEAR = 365;
const HALF = 0.5;
const LATEST_BAPTISM_IN_YEARS = 3;
const SOURCE_START = '(';
export const dateless: DateRange = { earliest: 0, latest: 0 };
const marriageFacts = new Set([LifeFact.LATER_MARRIAGE, LifeFact.MARRIAGE]);

export function knownLife(person: Person): KnownLife {
  const { baptism, birth, death, details = [], id, marriage, relationships } = person;
  const factOf = (kind: SideKind, text: string | undefined): KnownFact | null => {
    const range = rangeIn(text);
    const [shown = ''] = (text ?? '').split(SOURCE_START);
    return range == null ? null : { range, side: sideOf(kind, id, shown.trim()) };
  };
  const baptized = factOf(SideKind.BAPTISM, baptism);
  const later = details.flatMap(({ fact, text }) =>
    fact != null && marriageFacts.has(fact) ? [text] : [],
  );
  const outside = relationships.map((relationship) =>
    relationship.name == null ? undefined : relationship.date,
  );
  const born = factOf(SideKind.BIRTH, birth);
  return {
    baptism: baptized,
    birth: born,
    bornIn: bornIn(born, baptized),
    death: factOf(SideKind.DEATH, death),
    marriages: [marriage, later, outside]
      .flat()
      .flatMap((text) => factOf(SideKind.MARRIAGE, text) ?? []),
    person,
  };
}

export function middleYears(from: DateRange, to: DateRange): number {
  const ages = [
    yearsBetween(from.latest, to.earliest),
    yearsBetween(from.earliest, to.latest),
  ].filter((age) => Number.isFinite(age));
  const [first = 0, second = first] = ages;
  return Math.max(0, Math.floor(first + (second - first) * HALF));
}

export function sideOf(kind: SideKind, id: string, text: string): AlertSide {
  return { kind, subject: { id, kind: SubjectKind.PERSON }, text };
}

export function documentSide(kind: SideKind, { id }: FamilyDocument, text: string): AlertSide {
  return { kind, subject: { id, kind: SubjectKind.DOCUMENT }, text };
}

function bornIn(birth: KnownFact | null, baptism: KnownFact | null): KnownFact | null {
  if (baptism == null) {
    return birth;
  }
  const { earliest, latest } = baptism.range;
  const range = { earliest: earliest - LATEST_BAPTISM_IN_YEARS * DAYS_IN_YEAR, latest };
  if (birth == null) {
    return { ...baptism, range };
  }
  return overlaps(birth.range, range)
    ? {
        ...birth,
        range: {
          earliest: Math.max(birth.range.earliest, range.earliest),
          latest: Math.min(birth.range.latest, latest),
        },
      }
    : birth;
}

export type KnownFact = { range: DateRange; side: AlertSide };

export type KnownLife = {
  baptism: KnownFact | null;
  birth: KnownFact | null;
  bornIn: KnownFact | null;
  death: KnownFact | null;
  marriages: ReadonlyArray<KnownFact>;
  person: Person;
};
