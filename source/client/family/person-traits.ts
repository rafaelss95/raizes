import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { PreparationStep } from '#source/client/app/preparation-step';
import type { Person } from '#source/client/family/family-types';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { firstCitation } from '#source/client/family/known-year';
import { lifeEvents, momentOf } from '#source/client/family/life-events';
import { newPeople } from '#source/client/family/new-items';
import { greatest, least } from '#source/domain/extremes';

const YEARS_PER_CENTURY = 100;
const SPACES_PATTERN = /\s+/u;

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

const documentedIds = rememberedByFamily(
  () => new Set(family().documents.flatMap(({ people }) => people)),
);
const familySurnames = rememberedByFamily(() => new Set(family().surnames));
const knownTraits = {
  [TraitKind.DOCUMENTS]: valuesOf(({ id }) => [
    documentedIds().has(id) ? DocumentState.WITH : DocumentState.WITHOUT,
  ]),
  [TraitKind.ERAS]: valuesOf(centuriesOf),
  [TraitKind.LIVES]: valuesOf(({ isDeceased }) => [
    isDeceased === true ? LifeState.DECEASED : LifeState.LIVING,
  ]),
  [TraitKind.PLACES]: valuesOf(placesOf),
  [TraitKind.SURNAMES]: valuesOf(surnamesOf),
} satisfies TraitValues;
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

export function traitSteps(): ReadonlyArray<PreparationStep> {
  return Object.values(knownTraits);
}

export function traitValues(kind: TraitKind, id: string): ReadonlyArray<string> {
  switch (kind) {
    case TraitKind.DOCUMENTS:
    case TraitKind.ERAS:
    case TraitKind.LIVES:
      return knownTraits[kind]().get(id) ?? [];
    case TraitKind.NEWS:
      return newsOf(id);
    case TraitKind.PLACES:
    case TraitKind.SURNAMES:
      return knownTraits[kind]().get(id) ?? [];
  }
}

function centuriesOf(person: Person): ReadonlyArray<string> {
  const ownYears = Object.values(LifeFact).flatMap((fact) => momentOf(person, fact).year ?? []);
  const years = ownYears.length > 0 ? ownYears : [firstCitation(person.id)?.year ?? []].flat();
  const centuries = years.map((year) => numberFrom(centuryOf(numberFrom(year))));
  if (centuries.length === 0) {
    return [UnknownTrait.DATE];
  }
  const first = least(centuries);
  const count = greatest(centuries) - first + 1;
  return Array.from({ length: count }, (_value, index) => String(first + index));
}

function newsOf(id: string): ReadonlyArray<NewsState> {
  const isListed = traitValues(TraitKind.LIVES, id).length > 0;
  const state = newPeople.has(id) ? NewsState.NEW : NewsState.SEEN;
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

function surnamesOf({ name }: Person): ReadonlyArray<string> {
  const words = name.split(SPACES_PATTERN).slice(1);
  const names = new Set(words.filter((word) => familySurnames().has(word)));
  return names.size === 0 ? [UnknownTrait.SURNAME] : [...names];
}

function valuesOf(read: (person: Person) => ReadonlyArray<string>): () => PersonValues {
  return rememberedByFamily(
    () =>
      new Map(
        family().people.map((person) => [
          person.id,
          person.isPlaceholder === true ? [] : read(person),
        ]),
      ),
  );
}

type PersonValues = ReadonlyMap<string, ReadonlyArray<string>>;

export type TraitFilter = Readonly<Record<TraitKind, ReadonlyArray<string> | null>>;

type TraitValues = Readonly<Record<Exclude<TraitKind, TraitKind.NEWS>, () => PersonValues>>;
