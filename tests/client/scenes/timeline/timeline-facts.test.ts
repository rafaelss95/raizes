import { beforeEach, expect, test } from 'vitest';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Family, Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { readFactDate } from '#source/client/family/fact-dates';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { collectFacts, FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { datedFamily } from '#tests/support/dated-family';
import { spouseOf } from '#tests/support/relationships';
import { sceneFamily } from '#tests/support/scene-family';

const LATER_MARRIAGE = '04/05/1960, Porto';
const lives: Readonly<Record<string, Partial<Person>>> = {
  aunt: {
    details: [{ fact: LifeFact.MARRIAGE, label: 'Casamento', text: LATER_MARRIAGE }],
    relationships: [spouseOf('grandfather')],
  },
  grandfather: {
    details: [{ fact: LifeFact.LATER_MARRIAGE, label: 'Casamento', text: LATER_MARRIAGE }],
    marriage: '06/07/1955, Porto',
    relationships: [spouseOf('grandmother'), spouseOf('aunt')],
  },
  grandmother: { marriage: '06/07/1955, Porto', relationships: [spouseOf('grandfather')] },
};

beforeEach(() => {
  setFamily(datedFamily());
  setViewer(null);
  viewState.rootId = 'child';
});

test.each([
  ['02/03/2001, Vila Nova/XX', '', '2/3/2001 Vila Nova/XX'],
  ['março/1930', '', '0/3/1930 '],
  ['', '~1932', '0/0/~1932 '],
  ['', 'n. 01/02/1930', '1/2/1930 '],
  ['', '~1930', '0/0/~1930 '],
  ['1930, Vila Nova/XX', '', '0/0/1930 Vila Nova/XX'],
  ['Antes de 1930', '', 'none'],
  ['Entre 01/02/1930 e 03/02/1930', '', '0/2/1930 '],
  ['Entre 1930 e 1932', '', 'none'],
  ['desconhecida', '', 'none'],
])('reads the date %s %s', (text, card, expected) =>
  expect(writtenFact(readFactDate(text, card))).toBe(expected),
);

test('puts the facts in order, with the marriage only once', () => {
  const facts = collectFacts().map(({ kind, year }) => `${year} ${kind}`);
  expect(facts).toStrictEqual([
    '1930 birth',
    '1930 baptism',
    '1932 birth',
    '1955 marriage',
    '1999 death',
    '2001 birth',
  ]);
});

test('counts the age at death', () => {
  const ages = collectFacts().map(({ age }) => age);
  expect(ages.join('')).toBe('69');
});

test('keeps the month of a birth written in words', () => {
  setFamily(familyWith('grandfather', { birth: 'março/1930', shortBirth: '~1930' }));
  const births = collectFacts().filter(({ kind }) => kind === FactKind.BIRTH);
  expect(births.map((birth) => writtenFact(birth))).toContain('0/3/1930 ');
});

test.each([
  ['the wife does not tell it', { marriage: '' }],
  ['the wife tells it with the place', { marriage: '05/06/1955, Vila Nova/XX' }],
])('tells a marriage once when %s', (_title, changed) => {
  setFamily(familyWith('grandmother', changed));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map(({ people: couple }) => couple)).toStrictEqual([
    ['grandfather', 'grandmother'],
  ]);
});

test('keeps the place that only one of the couple tells', () => {
  setFamily(familyWith('grandmother', { marriage: '05/06/1955, Vila Nova/XX' }));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map((marriage) => writtenFact(marriage))).toStrictEqual([
    '5/6/1955 Vila Nova/XX',
  ]);
});

test('does not borrow the place of a marriage with another date', () => {
  setFamily(familyWith('grandmother', { marriage: '07/08/1955, Vila Nova/XX' }));
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map(({ place }) => place)).toStrictEqual(['']);
});

test('does not choose between two partners', () => {
  setFamily(familyWith('father', { marriage: '05/06/1990' }));
  expect(collectFacts().some(({ year }) => year === 1990)).toBe(false);
});

test('tells once each marriage of a person who married twice', () => {
  const people = sceneFamily.people.map((person) =>
    Object.assign(structuredClone(person), lives[person.id]),
  );
  setFamily({ ...sceneFamily, people });
  const marriages = collectFacts().filter(({ kind }) => kind === FactKind.MARRIAGE);
  expect(marriages.map(({ day, people: couple, year }) => [year, day, couple])).toStrictEqual([
    [1955, 6, ['grandfather', 'grandmother']],
    [1960, 4, ['grandfather', 'aunt']],
  ]);
});

function familyWith(id: string, changed: Partial<Person>): Family {
  const { people, ...family } = datedFamily();
  Object.assign(people.find((person) => person.id === id) ?? {}, changed);
  return { ...family, people };
}

function writtenFact(date: FactDate | null): string {
  if (date == null) {
    return 'none';
  }
  const { day, isApproximate, month, place, year } = date;
  return `${day}/${month}/${isApproximate ? '~' : ''}${year} ${place}`;
}
