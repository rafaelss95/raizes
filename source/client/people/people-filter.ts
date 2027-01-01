import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { Person } from '#source/client/family/family-types';
import { hasChosenStart } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { choicesIn, isChosen } from '#source/client/controls/filter-choices';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import { family, isGuest } from '#source/client/family/family-store';
import { kinGroupOf, kinGroupValue } from '#source/client/family/kin-groups';
import { LinkLevel } from '#source/client/family/link-level';
import { pathLevel } from '#source/client/family/path-level';
import { isPersonMatch } from '#source/client/family/people-list';
import { hasPhoto } from '#source/client/photos/person-photos';

export enum LifeState {
  DECEASED = 'deceased',
  LIVING = 'living',
}

export enum MissingPart {
  DATE = 'no-date',
  DOCUMENT = 'no-document',
  PHOTO = 'no-photo',
  WHOLE = 'complete',
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });
export const everyone: PeopleFilter = {
  branches: null,
  ids: null,
  kin: null,
  levels: null,
  lives: null,
  missing: null,
};

export function filterFrom(value: string): PeopleFilter {
  const parts = value.split(VALUE_SEPARATOR);
  return {
    branches: choicesIn(parts, allBranchIds()),
    ids: null,
    kin: choicesIn(parts, kinValues()),
    levels: choicesIn(parts, Object.values(LinkLevel)),
    lives: choicesIn(parts, Object.values(LifeState)),
    missing: isGuest() ? null : choicesIn(parts, Object.values(MissingPart)),
  };
}

export function filterValue({ branches, kin, levels, lives, missing }: PeopleFilter): string {
  return [branches, lives, levels, kin, missing]
    .flatMap((choices) => choices ?? [])
    .join(VALUE_SEPARATOR);
}

export function isPeopleFilter(value: string): boolean {
  return filterValue(filterFrom(value)) === value;
}

export function listedPeople(): ReadonlyArray<Person> {
  return family()
    .people.filter(({ isPlaceholder }) => isPlaceholder !== true)
    .toSorted((one, other) => collator.compare(one.name, other.name));
}

export function peopleMatching(filter: PeopleFilter, searchText = ''): ReadonlyArray<Person> {
  const documented = new Set(family().documents.flatMap(({ people }) => people));
  return listedPeople().filter(
    (person) => isInFilter(person, filter, documented) && isPersonMatch(person.id, searchText),
  );
}

function kinValueOf(id: string): string {
  return kinGroupValue(kinGroupOf(viewState.rootId, id));
}

function hasDate({ baptism, birth, death, shortBirth, shortDeath }: Person): boolean {
  return [baptism, birth, death, shortBirth, shortDeath].some((date) => (date ?? '').length > 0);
}

function isInFilter(
  person: Person,
  { branches, ids, kin, levels, lives, missing }: PeopleFilter,
  documented: ReadonlySet<string>,
): boolean {
  const { id } = person;
  const checks = [
    isChosen(branches, branchesOf(id) ?? []),
    isChosen(ids, [id]),
    kin == null || isChosen(kin, [kinValueOf(id)]),
    levels == null || isChosen(levels, [pathLevel(id) ?? '']),
    isChosen(lives, [lifeOf(person)]),
    isChosen(missing, missingParts(person, documented)),
  ];
  return checks.every(Boolean);
}

function kinValues(): ReadonlyArray<string> {
  return hasChosenStart() ? [...new Set(listedPeople().map(({ id }) => kinValueOf(id)))] : [];
}

function lifeOf({ isDeceased }: Person): LifeState {
  return isDeceased === true ? LifeState.DECEASED : LifeState.LIVING;
}

function missingParts(person: Person, documented: ReadonlySet<string>): ReadonlyArray<MissingPart> {
  const parts = [
    hasDate(person) ? [] : [MissingPart.DATE],
    documented.has(person.id) ? [] : [MissingPart.DOCUMENT],
    hasPhoto(person.id) ? [] : [MissingPart.PHOTO],
  ].flat();
  return parts.length === 0 ? [MissingPart.WHOLE] : parts;
}

export type PeopleFilter = {
  branches: FilterChoices;
  ids: FilterChoices;
  kin: FilterChoices;
  levels: FilterChoices;
  lives: FilterChoices;
  missing: FilterChoices;
};
