import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { Person } from '#source/client/family/family-types';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { choicesIn, isChosen } from '#source/client/controls/filter-choices';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import { family, isGuest } from '#source/client/family/family-store';
import { kinGroupOf, kinGroupValue } from '#source/client/family/kin-groups';
import { firmestFirst, pathLevel } from '#source/client/family/path-level';
import { comparePeople, isPersonMatch } from '#source/client/family/people-list';
import { hasTraits, traitCounts, TraitKind } from '#source/client/family/person-traits';
import { hasPicture } from '#source/client/photos/person-photos';

export enum CountedKey {
  BRANCHES = 'branches',
  LEVELS = 'levels',
  MISSING = 'missing',
}

export enum MissingPart {
  DATE = 'no-date',
  DOCUMENT = 'no-document',
  PHOTO = 'no-photo',
  WHOLE = 'complete',
}

export const everyone: PeopleFilter = {
  branches: null,
  eras: null,
  ids: null,
  kin: null,
  levels: null,
  lives: null,
  missing: null,
  news: null,
  places: null,
  surnames: null,
};

export function filterFrom(value: string): PeopleFilter {
  if (value.length === 0) {
    return everyone;
  }
  const parts = value.split(VALUE_SEPARATOR);
  return {
    branches: choicesIn(parts, allBranchIds()),
    eras: traitsIn(parts, TraitKind.ERAS),
    ids: null,
    kin: choicesIn(parts, kinValues()),
    levels: choicesIn(parts, firmestFirst),
    lives: traitsIn(parts, TraitKind.LIVES),
    missing: isGuest() ? null : choicesIn(parts, Object.values(MissingPart)),
    news: isGuest() ? null : traitsIn(parts, TraitKind.NEWS),
    places: traitsIn(parts, TraitKind.PLACES),
    surnames: traitsIn(parts, TraitKind.SURNAMES),
  };
}

export function filterValue(filter: PeopleFilter): string {
  const { branches, eras, kin, levels, lives, missing, news, places, surnames } = filter;
  return [branches, lives, levels, kin, missing, eras, news, places, surnames]
    .flatMap((choices) => choices ?? [])
    .join(VALUE_SEPARATOR);
}

export function isPeopleFilter(value: string): boolean {
  return filterValue(filterFrom(value)) === value;
}

export function listedPeople(): ReadonlyArray<Person> {
  return realPeople().toSorted(comparePeople);
}

export function choiceCounts(key: CountedKey): ReadonlyMap<string, number> {
  const documented = documentedIds();
  const counts = new Map<string, number>();
  for (const person of realPeople()) {
    for (const value of countedValues(key, person, documented)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return counts;
}

export function peopleMatching(filter: PeopleFilter, searchText = ''): ReadonlyArray<Person> {
  return unsortedMatches(filter)
    .filter(({ id }) => isPersonMatch(id, searchText))
    .toSorted(comparePeople);
}

function countedValues(
  key: CountedKey,
  person: Person,
  documented: ReadonlySet<string>,
): ReadonlyArray<string> {
  switch (key) {
    case CountedKey.BRANCHES:
      return branchesOf(person.id) ?? [];
    case CountedKey.LEVELS:
      return [pathLevel(person.id) ?? ''];
    case CountedKey.MISSING:
      return missingParts(person, documented);
  }
}

function documentedIds(): ReadonlySet<string> {
  return new Set(family().documents.flatMap(({ people }) => people));
}

function kinValueOf(id: string): string {
  return kinGroupValue(kinGroupOf(viewState.rootId, id));
}

function hasDate({ baptism, birth, death, shortBirth, shortDeath }: Person): boolean {
  return [baptism, birth, death, shortBirth, shortDeath].some((date) => (date ?? '').length > 0);
}

function isInFilter(
  person: Person,
  filter: PeopleFilter,
  documented: ReadonlySet<string>,
): boolean {
  const { id } = person;
  const { branches, ids, kin, levels, missing } = filter;
  const checks = [
    isChosen(branches, branchesOf(id) ?? []),
    isChosen(ids, [id]),
    kin == null || isChosen(kin, [kinValueOf(id)]),
    levels == null || isChosen(levels, [pathLevel(id) ?? '']),
    isChosen(missing, missingParts(person, documented)),
    hasTraits(id, {
      [TraitKind.ERAS]: filter.eras,
      [TraitKind.LIVES]: filter.lives,
      [TraitKind.NEWS]: filter.news,
      [TraitKind.PLACES]: filter.places,
      [TraitKind.SURNAMES]: filter.surnames,
    }),
  ];
  return checks.every(Boolean);
}

function kinValues(): ReadonlyArray<string> {
  return hasChosenStart() ? [...new Set(listedPeople().map(({ id }) => kinValueOf(id)))] : [];
}

function missingParts(person: Person, documented: ReadonlySet<string>): ReadonlyArray<MissingPart> {
  const parts = [
    hasDate(person) ? [] : [MissingPart.DATE],
    documented.has(person.id) ? [] : [MissingPart.DOCUMENT],
    hasPicture(person.id) ? [] : [MissingPart.PHOTO],
  ].flat();
  return parts.length === 0 ? [MissingPart.WHOLE] : parts;
}

function realPeople(): ReadonlyArray<Person> {
  return family().people.filter(({ isPlaceholder }) => isPlaceholder !== true);
}

function unsortedMatches(filter: PeopleFilter): ReadonlyArray<Person> {
  const documented = documentedIds();
  return realPeople().filter((person) => isInFilter(person, filter, documented));
}

function traitsIn(parts: ReadonlyArray<string>, kind: TraitKind): FilterChoices {
  return choicesIn(parts, [...traitCounts(kind).keys()]);
}

export type PeopleFilter = {
  branches: FilterChoices;
  eras: FilterChoices;
  ids: FilterChoices;
  kin: FilterChoices;
  levels: FilterChoices;
  lives: FilterChoices;
  missing: FilterChoices;
  news: FilterChoices;
  places: FilterChoices;
  surnames: FilterChoices;
};
