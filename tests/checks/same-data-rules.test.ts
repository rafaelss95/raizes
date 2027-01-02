import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { sameDataProblems } from '#source/checks/same-data-rules';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { familyWithPerson } from '#tests/support/scene-family';

const START = /^Person \d+ of the family data/u;
const inPorto = { label: 'Lugar', place: 'Porto, SP, Brasil' };

function problemsWith(changes: Partial<Person>): ReadonlyArray<string> {
  return sameDataProblems(familyWithPerson('father', changes)).map((problem) =>
    problem.replace(START, '').trim(),
  );
}

test.each<Partial<Person>>([
  {},
  { birth: '05/06/1980, Porto/SP (caderno antigo)', birthProof: Proof.PROBABLE },
  { birth: 'Natural de Porto/SP', places: [{ ...inPorto, fact: LifeFact.BIRTH }] },
  { baptism: '05/06/1980', baptismProof: Proof.BOOK },
  { death: 'Entre 2001 e 2003 (inventário)', isDeceased: true, shortDeath: '2001 a 2003' },
  { details: [{ fact: LifeFact.BURIAL, label: 'Sepultamento', text: 'Cemitério, Porto/SP' }] },
])('tells the same on the page, in the book, and in the family sheet: %o', (changes) =>
  expect(problemsWith(changes)).toStrictEqual([]),
);

test('refuses a card with another year', () =>
  expect(problemsWith({ birth: '05/06/1980', shortBirth: 'n. 1981' })).toStrictEqual([
    'has a year on the card that differs from the page of the person',
  ]));

test('refuses a place written in two ways', () => {
  const places = [inPorto, { ...inPorto, place: 'Porto, Brasil' }];
  expect(problemsWith({ places })).toStrictEqual(['writes a place in a second way']);
});
