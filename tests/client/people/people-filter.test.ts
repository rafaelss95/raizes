import { beforeEach, expect, test } from 'vitest';
import type { PeopleFilter } from '#source/client/people/people-filter';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { LinkLevel } from '#source/client/family/link-level';
import { LifeState } from '#source/client/family/person-traits';
import { PortraitKind } from '#source/client/family/portrait';
import {
  choiceCounts,
  CountedKey,
  everyone,
  filterFrom,
  filterValue,
  isPeopleFilter,
  MissingPart,
  peopleMatching,
} from '#source/client/people/people-filter';
import { setPhotos } from '#source/client/photos/person-photos';
import { withPortrait } from '#tests/support/portrait-people';
import { sampleFamily } from '#tests/support/sample-family';

const FULL_VALUE = 'lago,living,family,no-photo';

function idsWith(changes: Partial<PeopleFilter>, searchText = ''): ReadonlyArray<string> {
  return peopleMatching({ ...everyone, ...changes }, searchText).map(({ id }) => id);
}

beforeEach(() => {
  setFamily(sampleFamily);
  setPhotos([{ personId: 'child', version: 'first' }]);
});

test('lists everyone by name', () => {
  const names = peopleMatching(everyone).map(({ name }) => name);
  expect(names).toHaveLength(sampleFamily.people.length);
  expect(names.at(0)).toBe('Ana Clara do Bosque Lago');
  expect(names.at(-1)).toBe('Helena Serra Lago');
});

test('leaves out who only holds a place in the tree', () => {
  const people = sampleFamily.people.map((person) => ({
    ...person,
    isPlaceholder: person.id === 'child',
  }));
  setFamily({ ...sampleFamily, people });
  expect(idsWith({})).not.toContain('child');
});

test('filters by branch, life and what is missing', () => {
  expect(idsWith({ lives: [LifeState.DECEASED] })).toStrictEqual(['grandfather']);
  expect(idsWith({ lives: [LifeState.LIVING] })).not.toContain('grandfather');
  expect(idsWith({ branches: ['lago'] })).toContain('grandfather');
  expect(idsWith({ branches: ['lago'] })).not.toContain('aunt');
  expect(idsWith({ missing: [MissingPart.PHOTO] })).not.toContain('child');
  expect(idsWith({ missing: [MissingPart.DATE] })).not.toContain('grandfather');
  expect(idsWith({ missing: [MissingPart.DATE] })).toContain('aunt');
  expect(idsWith({ missing: [MissingPart.DOCUMENT] })).toHaveLength(sampleFamily.people.length);
});

test('does not miss the photo of who has a portrait', () => {
  const portrait = { file: 'documents/portrait-1.webp', kind: PortraitKind.PHOTO };
  setFamily({ ...sampleFamily, people: withPortrait('aunt', portrait) });
  const missing = idsWith({ missing: [MissingPart.PHOTO] });
  expect(missing).not.toContain('aunt');
  expect(missing).toContain('mother');
});

test('filters by how the way to each one is known and by the name', () => {
  viewState.rootId = 'child';
  expect(idsWith({ levels: [LinkLevel.DOCUMENT] })).toStrictEqual(['child']);
  expect(idsWith({ levels: [LinkLevel.FAMILY] })).toHaveLength(sampleFamily.people.length - 1);
  expect(idsWith({ levels: [LinkLevel.PROBABLE] })).toStrictEqual([]);
  expect(idsWith({}, 'eva')).toStrictEqual(['aunt']);
  expect(idsWith({ ids: ['aunt', 'child'] })).toStrictEqual(['child', 'aunt']);
  expect(idsWith({ kin: ['self', 'aunts-1'] })).toStrictEqual(['child', 'aunt']);
});

test('reads its own address again', () => {
  expect(filterValue(filterFrom(FULL_VALUE))).toBe(FULL_VALUE);
  expect(filterValue(everyone)).toBe('');
  expect(isPeopleFilter(FULL_VALUE)).toBe(true);
  expect(isPeopleFilter('')).toBe(true);
  expect(isPeopleFilter('stranger')).toBe(false);
  expect(isPeopleFilter('lago,stranger')).toBe(false);
});

test('tells a guest nothing about what is missing', () => {
  setFamily({ ...sampleFamily, isGuest: true });
  expect(filterFrom('no-photo')).toStrictEqual(everyone);
});

test.each([
  { key: CountedKey.BRANCHES, values: ['lago', 'bosque'] },
  { key: CountedKey.LEVELS, values: [LinkLevel.DOCUMENT, LinkLevel.FAMILY] },
  { key: CountedKey.MISSING, values: Object.values(MissingPart) },
])('counts in "$key" the people that each choice lists', ({ key, values }) => {
  viewState.rootId = 'child';
  const listed = values.flatMap((value) => {
    const people = idsWith({ [key]: [value] });
    return people.slice(0, 1).map(() => [value, people.length] as const);
  });
  expect(choiceCounts(key)).toStrictEqual(new Map(listed));
});
