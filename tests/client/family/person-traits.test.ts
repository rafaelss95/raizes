import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import {
  centuryOf,
  DocumentState,
  hasTraits,
  LifeState,
  anyTrait,
  TraitKind,
  traitCounts,
  traitValues,
  UnknownTrait,
} from '#source/client/family/person-traits';
import { mapFamily } from '#tests/support/map-family';
import { familyWithPerson } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(mapFamily);
});

test.each([
  { century: '19', year: 1801 },
  { century: '19', year: 1900 },
  { century: '20', year: 1901 },
])('places the year $year in the century $century', ({ century, year }) => {
  expect(centuryOf(year)).toBe(century);
});

test.each([
  { id: 'grandfather', kind: TraitKind.DOCUMENTS, values: [DocumentState.WITH] },
  { id: 'child', kind: TraitKind.DOCUMENTS, values: [DocumentState.WITHOUT] },
  { id: 'grandfather', kind: TraitKind.ERAS, values: ['20'] },
  { id: 'aunt', kind: TraitKind.ERAS, values: [UnknownTrait.DATE] },
  { id: 'grandfather', kind: TraitKind.LIVES, values: [LifeState.DECEASED] },
  { id: 'child', kind: TraitKind.LIVES, values: [LifeState.LIVING] },
  { id: 'father', kind: TraitKind.PLACES, values: ['valley', 'shore'] },
  { id: 'aunt', kind: TraitKind.PLACES, values: [UnknownTrait.PLACE] },
  { id: 'child', kind: TraitKind.SURNAMES, values: ['Bosque', 'Lago'] },
  { id: 'stranger', kind: TraitKind.SURNAMES, values: [] },
])('reads $kind of $id', ({ id, kind, values }) => {
  expect(traitValues(kind, id)).toStrictEqual(values);
});

test('covers every century of a long life', () => {
  setFamily(familyWithPerson('grandfather', { birth: '01/02/1899', death: '03/04/2001' }));
  expect(traitValues(TraitKind.ERAS, 'grandfather')).toStrictEqual(['19', '20', '21']);
});

test('finds no surname in a first name, and nothing in who only holds a place', () => {
  setFamily(familyWithPerson('aunt', { name: 'Eva' }));
  expect(traitValues(TraitKind.SURNAMES, 'aunt')).toStrictEqual([UnknownTrait.SURNAME]);
  setFamily(familyWithPerson('aunt', { isPlaceholder: true }));
  expect(traitValues(TraitKind.LIVES, 'aunt')).toStrictEqual([]);
});

test('counts the people of each value', () => {
  expect([...traitCounts(TraitKind.LIVES)]).toStrictEqual([
    [LifeState.LIVING, mapFamily.people.length - 1],
    [LifeState.DECEASED, 1],
  ]);
});

test('joins the filters, and ignores the ones without a choice', () => {
  expect(hasTraits('child', anyTrait)).toBe(true);
  expect(hasTraits('child', {})).toBe(true);
  const filter = Object.fromEntries([
    [TraitKind.LIVES, [LifeState.LIVING]],
    [TraitKind.SURNAMES, ['Lago']],
  ]);
  expect(hasTraits('child', filter)).toBe(true);
  expect(hasTraits('aunt', filter)).toBe(false);
  expect(hasTraits('grandfather', filter)).toBe(false);
});
