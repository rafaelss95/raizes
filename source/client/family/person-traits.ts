import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Family, Person } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firstCitation } from '#source/client/family/known-year';
import { lifeEvents, momentOf } from '#source/client/family/life-events';
import { isNewPerson } from '#source/client/family/new-people';

const YEARS_PER_CENTURY = 100;
const SPACES_PATTERN = /\s+/u;
const valuesByFamily = new WeakMap<Family, TraitValues>();

export enum DocumentState {
  WITH = 'with',
  WITHOUT = 'without',
}

export enum LifeState {
  DECEASED = 'deceased',
  LIVING = 'living',
}

export enum NewsState {
  NEW = 'new',
  SEEN = 'seen',
}

export enum TraitKind {
  DOCUMENTS = 'documented',
  ERAS = 'era',
  LIVES = 'life',
  NEWS = 'news',
  PLACES = 'from',
  SURNAMES = 'surname',
}

export enum UnknownTrait {
  DATE = 'undated',
  PLACE = 'unplaced',
  SURNAME = 'unnamed',
}

const fixedValues = new Map<TraitKind, ReadonlyArray<string>>([
  [TraitKind.NEWS, Object.values(NewsState)],
]);
export const anyTrait: TraitFilter = {
  [TraitKind.DOCUMENTS]: null,
  [TraitKind.ERAS]: null,
  [TraitKind.LIVES]: null,
  [TraitKind.NEWS]: null,
  [TraitKind.PLACES]: null,
  [TraitKind.SURNAMES]: null,
};

export function centuryOf(year: number): string {
  return String(Math.ceil(year / YEARS_PER_CENTURY));
}

export function hasTraits(id: string, filter: Partial<TraitFilter>): boolean {
  return Object.values(TraitKind).every((kind) => {
    const choices = filter[kind] ?? null;
    return choices == null || traitValues(kind, id).some((value) => choices.includes(value));
  });
}

export function traitCounts(kind: TraitKind): ReadonlyMap<string, number> {
  const counts = new Map<string, number>((fixedValues.get(kind) ?? []).map((value) => [value, 0]));
  for (const { id } of family().people) {
    for (const value of traitValues(kind, id)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return counts;
}

export function traitValues(kind: TraitKind, id: string): ReadonlyArray<string> {
  const known = knownTraits();
  switch (kind) {
    case TraitKind.DOCUMENTS:
    case TraitKind.ERAS:
    case TraitKind.LIVES:
      return known[kind].get(id) ?? [];
    case TraitKind.NEWS:
      return newsOf(id);
    case TraitKind.PLACES:
    case TraitKind.SURNAMES:
      return known[kind].get(id) ?? [];
  }
}

function centuriesOf(person: Person): ReadonlyArray<string> {
  const ownYears = Object.values(LifeFact).flatMap((fact) => momentOf(person, fact).year ?? []);
  const years = ownYears.length > 0 ? ownYears : [firstCitation(person.id)?.year ?? []].flat();
  const centuries = years.map((year) => numberFrom(centuryOf(numberFrom(year))));
  if (centuries.length === 0) {
    return [UnknownTrait.DATE];
  }
  const first = Math.min(...centuries);
  const count = Math.max(...centuries) - first + 1;
  return Array.from({ length: count }, (_value, index) => String(first + index));
}

function knownTraits(): TraitValues {
  const loaded = family();
  const known = valuesByFamily.get(loaded) ?? readTraits(loaded);
  valuesByFamily.set(loaded, known);
  return known;
}

function newsOf(id: string): ReadonlyArray<NewsState> {
  const isListed = traitValues(TraitKind.LIVES, id).length > 0;
  const state = isNewPerson(id) ? NewsState.NEW : NewsState.SEEN;
  return isListed ? [state] : [];
}

function placesOf({ id }: Person): ReadonlyArray<string> {
  const { places } = family();
  const values = new Set(
    lifeEvents(id).flatMap(({ placeId }) => {
      const { insideOf = [], state = [] } = places[placeId] ?? {};
      return [placeId, insideOf, insideOf.length === 0 ? state : []].flat();
    }),
  );
  return values.size === 0 ? [UnknownTrait.PLACE] : [...values];
}

function readTraits({ documents, people, surnames }: Family): TraitValues {
  const documented = new Set(documents.flatMap((document) => document.people));
  const known = new Set(surnames);
  const valuesOf = (read: (person: Person) => ReadonlyArray<string>): PersonValues =>
    new Map(people.map((person) => [person.id, person.isPlaceholder === true ? [] : read(person)]));
  return {
    [TraitKind.DOCUMENTS]: valuesOf(({ id }) => [
      documented.has(id) ? DocumentState.WITH : DocumentState.WITHOUT,
    ]),
    [TraitKind.ERAS]: valuesOf(centuriesOf),
    [TraitKind.LIVES]: valuesOf(({ isDeceased }) => [
      isDeceased === true ? LifeState.DECEASED : LifeState.LIVING,
    ]),
    [TraitKind.PLACES]: valuesOf(placesOf),
    [TraitKind.SURNAMES]: valuesOf(({ name }) => {
      const words = name.split(SPACES_PATTERN).slice(1);
      const names = new Set(words.filter((word) => known.has(word)));
      return names.size === 0 ? [UnknownTrait.SURNAME] : [...names];
    }),
  };
}

type PersonValues = ReadonlyMap<string, ReadonlyArray<string>>;

export type TraitFilter = Readonly<Record<TraitKind, ReadonlyArray<string> | null>>;

type TraitValues = Readonly<Record<Exclude<TraitKind, TraitKind.NEWS>, PersonValues>>;
