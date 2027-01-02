import { expect, test } from 'vitest';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { personOf, setFamily } from '#source/client/family/family-store';
import { knownYear, oldestMention } from '#source/client/family/known-year';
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
  expect(knownYear(person)).toBe('1796');
  expect(cardYears(person)).toBe('† Citada em 1796');
  expect(shortCardYears(person)).toBe('† cit. 1796');
});

test.each([
  { baptism: '01/02/1790' },
  { marriage: '03/1790, Porto' },
  { baptism: '1800', marriage: '1790' },
])('counts the records of %o among the mentions', (changes) => {
  const person = show(changes, [record('1796')]);
  expect(cardYears(person)).toBe('† Citada em 1790');
  expect(oldestMention(person)).toBeNull();
});

test('tells which document has the oldest mention', () => {
  const person = show({ marriage: '1812' }, [record('1796', { title: 'Will' })]);
  expect(oldestMention(person)?.title).toBe('Will');
});

test.each([{ shortBirth: '~1750' }, { baptism: '1750', shortBirth: '' }])(
  'hides a mention that is later than the child of %o',
  (child) => {
    const changes = { father: { isDeceased: true, ...child }, grandmother: undated };
    setFamily({ ...familyWith(changes), documents: [record('1791')] });
    const person = personOf('grandmother');
    expect(oldestMention(person)).toBeNull();
    expect(cardYears(person)).toBe(cardCopy.full.deceasedWithoutDate);
    setFamily({ ...familyWith(changes), documents: [record('1740')] });
    expect(knownYear(person)).toBe('1740');
  },
);

test('counts a record that has no picture on the site', () => {
  const mentions = [{ title: 'Summary', year: '1693' }];
  const person = show({ mentions }, [record('1796')]);
  expect(cardYears(person)).toBe('† Citada em 1693');
  expect(oldestMention(person)?.title).toBe('Summary');
});

test('reads the year alone from a mention with an approximate year', () => {
  const mentions = [
    { title: 'Undated', year: 's/d' },
    { title: 'Summary', year: 'c. 1693' },
  ];
  const person = show({ mentions }, [record('1796')]);
  expect(knownYear(person)).toBe('1693');
  expect(oldestMention(person)).toStrictEqual({ title: 'Summary', year: '1693' });
});

test('keeps from a guest a mention that names someone alive', () => {
  setFamily(familyWith({}));
  const { name } = personOf('child');
  const mentions = [
    { title: `Birth of ${name}`, year: '1700' },
    { title: 'Summary', year: '1750' },
  ];
  setFamily(guestFamily(familyWith({ grandmother: { ...undated, mentions } })));
  expect(cardYears(personOf('grandmother'))).toBe('† Citada em 1750');
});

test('does not date the living, nor who is only in a clue', () => {
  const alive = show({ isDeceased: false }, [record('1796')]);
  expect(cardYears(alive)).toBe(cardCopy.full.withoutDate);
  const inClue = show({}, [record('1796', { isClue: true })]);
  expect(cardYears(inClue)).toBe(cardCopy.full.deceasedWithoutDate);
});

test('keeps from a guest the year of a closed document', () => {
  const documents = [record('1796', { people: ['grandmother', 'child'] })];
  setFamily(guestFamily({ ...familyWith({ grandmother: undated }), documents }));
  const person = personOf('grandmother');
  expect(cardYears(person)).toBe(cardCopy.full.deceasedWithoutDate);
});
