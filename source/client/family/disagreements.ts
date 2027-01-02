import type {
  CitedPerson,
  DocumentFact,
  DocumentRecord,
  PassageLines,
} from '#source/client/family/document-record';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { DaySpan } from '#source/client/family/written-dates';
import { DocumentFactKind } from '#source/client/family/document-record';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { birthSpanOf, daySpanOf, gapBetween } from '#source/client/family/written-dates';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';

export enum DisagreementKind {
  BIRTH = 'birth',
  BIRTHPLACE = 'birthplace',
  DEATH = 'death',
}

const EXACT_WEIGHT = 1_000_000;
const kinds = Object.values(DisagreementKind);
const datingKinds = [
  DocumentFactKind.RECORD,
  DocumentFactKind.DEATH,
  DocumentFactKind.MARRIAGE,
  DocumentFactKind.BAPTISM,
] as const;
const allDisagreements = rememberedByFamily((): ReadonlyArray<Disagreement> => {
  const readings = family().documents.flatMap((document) => readingsOf(document));
  const personIds = new Set(readings.map(({ personId }) => personId));
  return [...personIds].flatMap((personId) => personDisagreements(personId, readings));
});

export function disagreementsBetween(oneId: string, otherId: string): ReadonlyArray<Disagreement> {
  return allDisagreements().filter(({ readings }) => {
    const oneReadings = readings.filter(({ documentId }) => documentId === oneId);
    const other = readings.filter(({ documentId }) => documentId === otherId);
    return oneReadings.some((reading) => other.some((each) => gapOf(reading, each) > 0));
  });
}

export function disagreementsOf(personId: string): ReadonlyArray<Disagreement> {
  return allDisagreements().filter((disagreement) => disagreement.personId === personId);
}

export function documentsAgainst(documentId: string): ReadonlySet<string> {
  return new Set(
    allDisagreements().flatMap(({ readings }) => {
      const own = readings.filter((reading) => reading.documentId === documentId);
      return readings.flatMap((reading) =>
        own.some((each) => gapOf(each, reading) > 0) ? [reading.documentId] : [],
      );
    }),
  );
}

export function clearestPair({ readings }: Disagreement): ReadingPair | null {
  let clearest: ReadingPair | null = null;
  let widest = 0;
  for (const one of readings) {
    for (const other of readings) {
      const gap = gapOf(one, other);
      const weight = gap > 0 && isExact(one) && isExact(other) ? gap + EXACT_WEIGHT : gap;
      if (weight > widest) {
        clearest = [one, other];
        widest = weight;
      }
    }
  }
  return clearest;
}

function writtenDate({ facts }: DocumentRecord): string | null {
  for (const kind of datingKinds) {
    const date = facts.find((fact) => fact.kind === kind)?.date;
    if (date != null) {
      return date;
    }
  }
  return null;
}

function agreeingPlaces(one: string, other: string): boolean {
  return one === other || isInside(one, other) || isInside(other, one);
}

function factReading(
  fact: DocumentFact,
  { document, personId }: ReadingOwner,
): ReadonlyArray<Reading> {
  const { date, places } = fact;
  const kind = readingKind(fact.kind);
  const span = date == null ? null : daySpanOf(date);
  return date == null || span == null || kind == null
    ? []
    : [{ documentId: document.id, kind, personId, places, span, text: date }];
}

function gapOf(one: Reading, other: Reading): number {
  if (one.documentId === other.documentId) {
    return 0;
  }
  if (one.span != null && other.span != null) {
    return gapBetween(one.span, other.span);
  }
  return one.placeId == null || other.placeId == null || agreeingPlaces(one.placeId, other.placeId)
    ? 0
    : 1;
}

function isExact({ span }: Reading): boolean {
  return span != null && span.start === span.end;
}

function isInside(placeId: string, areaId: string): boolean {
  const { places } = family();
  const { insideOf, state } = places[placeId] ?? {};
  return (
    insideOf === areaId ||
    (state != null &&
      Object.values(places).some((place) => place.insideOf === areaId && place.state === state))
  );
}

function personDisagreements(
  personId: string,
  readings: ReadonlyArray<Reading>,
): ReadonlyArray<Disagreement> {
  return kinds.flatMap((kind) => {
    const own = readings.filter((each) => each.personId === personId && each.kind === kind);
    const apart = readingsApart(own);
    return apart.length === 0 ? [] : [{ kind, personId, readings: apart }];
  });
}

function personReadings(
  { age, birthplace, places }: CitedPerson,
  { document, personId }: ReadingOwner,
  date: string | null,
): ReadonlyArray<Reading> {
  const span = age == null || date == null ? null : birthSpanOf(age, date);
  const own = { documentId: document.id, personId, places };
  return [
    age == null || date == null || span == null
      ? []
      : {
          ...own,
          age,
          kind: DisagreementKind.BIRTH,
          span,
          text: disagreementTexts.ageIn(age, date),
        },
    birthplace?.placeId == null
      ? []
      : {
          ...own,
          kind: DisagreementKind.BIRTHPLACE,
          placeId: birthplace.placeId,
          text: family().places[birthplace.placeId]?.name ?? birthplace.name,
        },
  ].flat();
}

function readingKind(kind: DocumentFactKind): DisagreementKind | null {
  switch (kind) {
    case DocumentFactKind.BAPTISM:
      return null;
    case DocumentFactKind.BIRTH:
      return DisagreementKind.BIRTH;
    case DocumentFactKind.BURIAL:
      return null;
    case DocumentFactKind.DEATH:
      return DisagreementKind.DEATH;
    case DocumentFactKind.MARRIAGE:
    case DocumentFactKind.RECORD:
      return null;
  }
}

function readingsApart(readings: ReadonlyArray<Reading>): ReadonlyArray<Reading> {
  return readings.filter((one) => readings.some((other) => gapOf(one, other) > 0));
}

function readingsOf(document: FamilyDocument): ReadonlyArray<Reading> {
  const { record } = document;
  if (record == null) {
    return [];
  }
  const date = writtenDate(record);
  return record.people.flatMap((person) => {
    const { id, match } = person;
    if (match == null || match.isProbable === true) {
      return [];
    }
    const owner = { document, personId: match.personId };
    return [
      record.facts.flatMap((fact) => (fact.of === id ? factReading(fact, owner) : [])),
      personReadings(person, owner, date),
    ].flat();
  });
}

export type Disagreement = {
  kind: DisagreementKind;
  personId: string;
  readings: ReadonlyArray<Reading>;
};

export type Reading = {
  age?: string;
  documentId: string;
  kind: DisagreementKind;
  personId: string;
  placeId?: string;
  places: ReadonlyArray<PassageLines>;
  span?: DaySpan;
  text: string;
};

type ReadingOwner = { document: FamilyDocument; personId: string };

export type ReadingPair = readonly [Reading, Reading];
