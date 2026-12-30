import { expect, test } from 'vitest';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { personOf, setFamily } from '#source/client/family/family-store';
import { knownYear } from '#source/client/family/known-year';
import { YearKind } from '#source/client/family/year-kind';
import { guestFamily } from '#source/client/guest/guest-family';
import { cardCopy } from '#source/client/texts/card-texts';
import { familyWith } from '#tests/support/linked-family';

const undated = { isDeceased: true, shortBirth: '', shortDeath: '' };

function show(changes: Partial<Person>, documents: ReadonlyArray<FamilyDocument>): Person {
  setFamily({ ...familyWith({ grandmother: { ...undated, ...changes } }), documents });
  return personOf('grandmother');
}

function record(year: string, changes: Partial<FamilyDocument> = {}): FamilyDocument {
  return {
    address: '',
    id: year,
    kind: '',
    location: '',
    modernText: '',
    ownerIds: ['grandfather'],
    passages: [],
    people: ['grandmother'],
    sheets: [],
    thumbnail: '',
    title: '',
    year,
    ...changes,
  };
}

test('tells the year of the oldest document that names who has no date', () => {
  const person = show({}, [record('1812'), record('1796'), record('1750', { isClue: true })]);
  expect(knownYear(person)).toStrictEqual({ kind: YearKind.CITED, year: '1796' });
  expect(cardYears(person)).toBe('† Citada em 1796');
  expect(shortCardYears(person)).toBe('† cit. 1796');
});

test.each([
  [{ marriage: '03/1827, Porto' }, '† Casou em 1827'],
  [{ baptism: '01/02/1800', marriage: '1827' }, '† Batizada em 1800'],
  [{ shortDeath: '1850' }, '† 1850'],
])('prefers a year of the life of the person in %o', (changes, text) => {
  const person = show(changes, [record('1796')]);
  expect(cardYears(person)).toBe(text);
});

test('does not date the living, nor who is only in a clue', () => {
  const alive = show({ isDeceased: false }, [record('1796')]);
  expect(cardYears(alive)).toBe(cardCopy.withoutDate);
  const inClue = show({}, [record('1796', { isClue: true })]);
  expect(cardYears(inClue)).toBe(cardCopy.deceasedWithoutDate);
});

test('keeps from a guest the year of a closed document', () => {
  const documents = [record('1796', { people: ['grandmother', 'child'] })];
  setFamily(guestFamily({ ...familyWith({ grandmother: undated }), documents }));
  const person = personOf('grandmother');
  expect(cardYears(person)).toBe(cardCopy.deceasedWithoutDate);
});
