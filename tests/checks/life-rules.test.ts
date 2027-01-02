import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { lifeProblems } from '#source/checks/life-rules';
import { Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const PLACE = 'Person 1 of the family data';
const YEAR = 2026;
const lake = { fromText: 'de Lago', inText: 'em Lago', name: 'Lago', position: [0, 0] as const };

function problemsWith(child: Partial<Person>): ReadonlyArray<string> {
  const places = { lake: { ...lake, state: 'SP' } };
  return lifeProblems({ ...familyWith({ child }), places }, YEAR);
}

test('refuses a death of someone who is not marked as deceased', () => {
  expect(problemsWith({ death: '1999' })).toStrictEqual([
    `${PLACE} has a death and is not marked as deceased`,
  ]);
  expect(problemsWith({ death: '1999', isDeceased: true })).toStrictEqual([]);
});

test('refuses to call deceased someone who may be alive, because guests would see them', () => {
  expect(problemsWith({ birth: '05/02/1950', isDeceased: true })).toStrictEqual([
    `${PLACE} is marked as deceased without a death, and may be alive`,
  ]);
  expect(problemsWith({ birth: '05/02/1850', isDeceased: true })).toStrictEqual([]);
  expect(problemsWith({ birth: '05/02/1950' })).toStrictEqual([]);
  expect(problemsWith({ isDeceased: true })).toStrictEqual([]);
});

test('refuses a date proven by a paper that nobody can open', () => {
  const baptism = { baptism: '05/02/1850', baptismProof: Proof.ORIGINAL };
  expect(problemsWith(baptism)).toStrictEqual([
    `${PLACE} has a baptism proven by a paper that is not named`,
  ]);
  const factSources = { baptism: ['paper'] };
  expect(problemsWith({ ...baptism, factSources })).toStrictEqual([]);
  expect(problemsWith({ ...baptism, baptismProof: Proof.BOOK })).toStrictEqual([]);
});

test('refuses a city that the map does not have', () => {
  expect(problemsWith({ birth: '1850, Vale/SP (livro 1)' })).toStrictEqual([
    `${PLACE} has a birth in a city that is not in the places of the map`,
  ]);
  expect(problemsWith({ birth: 'Natural de Lago/SP (Vale/SP)' })).toStrictEqual([]);
});
