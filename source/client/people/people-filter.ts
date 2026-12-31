import type { Person } from '#source/client/family/family-types';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { branchesOf } from '#source/client/family/branches';
import { family, isGuest } from '#source/client/family/family-store';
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
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });
export const everyone: PeopleFilter = { branch: null, level: null, life: null, missing: null };

export function filterFrom(value: string): PeopleFilter {
  const parts = value.split(VALUE_SEPARATOR);
  return {
    branch: family().branches.find(({ id }) => parts.includes(id))?.id ?? null,
    level: Object.values(LinkLevel).find((level) => parts.includes(level)) ?? null,
    life: Object.values(LifeState).find((life) => parts.includes(life)) ?? null,
    missing: isGuest()
      ? null
      : (Object.values(MissingPart).find((part) => parts.includes(part)) ?? null),
  };
}

export function filterValue({ branch, level, life, missing }: PeopleFilter): string {
  return [branch, life, level, missing].filter((part) => part != null).join(VALUE_SEPARATOR);
}

export function isPeopleFilter(value: string): boolean {
  return filterValue(filterFrom(value)) === value;
}

export function peopleMatching(filter: PeopleFilter, searchText = ''): ReadonlyArray<Person> {
  const documented = new Set(family().documents.flatMap(({ people }) => people));
  return family()
    .people.filter(
      (person) =>
        person.isPlaceholder !== true &&
        isInFilter(person, filter, documented) &&
        isPersonMatch(person.id, searchText),
    )
    .toSorted((one, other) => collator.compare(one.name, other.name));
}

function hasDate({ baptism, birth, death, shortBirth, shortDeath }: Person): boolean {
  return [baptism, birth, death, shortBirth, shortDeath].some((date) => (date ?? '').length > 0);
}

function isInFilter(
  person: Person,
  { branch, level, life, missing }: PeopleFilter,
  documented: ReadonlySet<string>,
): boolean {
  const { id } = person;
  const checks = [
    branch == null || branchesOf(id)?.includes(branch) === true,
    level == null || pathLevel(id) === level,
    life == null || life === lifeOf(person),
    missing == null || isMissing(person, missing, documented),
  ];
  return checks.every(Boolean);
}

function isMissing(person: Person, part: MissingPart, documented: ReadonlySet<string>): boolean {
  switch (part) {
    case MissingPart.DATE:
      return !hasDate(person);
    case MissingPart.DOCUMENT:
      return !documented.has(person.id);
    case MissingPart.PHOTO:
      return !hasPhoto(person.id);
  }
}

function lifeOf({ isDeceased }: Person): LifeState {
  return isDeceased === true ? LifeState.DECEASED : LifeState.LIVING;
}

export type PeopleFilter = {
  branch: string | null;
  level: LinkLevel | null;
  life: LifeState | null;
  missing: MissingPart | null;
};
