import { beforeEach, expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { birthPlaceCount, lifeEvents } from '#source/client/family/life-events';
import { mapFamily } from '#tests/support/map-family';
import { formerSpouseOf } from '#tests/support/relationships';
import { familyWithPerson } from '#tests/support/scene-family';

function deducedDoubts(id: string): ReadonlyArray<boolean> {
  return lifeEvents(id).flatMap(({ fact, isProbable }) => (fact == null ? [isProbable] : []));
}

beforeEach(() => setFamily(mapFamily));

test('puts the events of a life in order, with their dates', () => {
  const events = lifeEvents('grandfather').map(({ date, fact, placeId, year }) => ({
    date,
    fact,
    placeId,
    year,
  }));
  expect(events).toStrictEqual([
    { date: 'por volta de 1930', fact: LifeFact.BIRTH, placeId: 'island', year: 1930 },
    { date: '06/07/1955', fact: LifeFact.MARRIAGE, placeId: 'harbor', year: 1955 },
    { date: '04/05/1960', fact: LifeFact.LATER_MARRIAGE, placeId: 'harbor', year: 1960 },
    { date: '05/06/1970', fact: null, placeId: 'valley', year: 1970 },
    { date: 'antes de 03/04/1999', fact: LifeFact.DEATH, placeId: 'harbor', year: 1999 },
    { date: '', fact: LifeFact.BURIAL, placeId: 'harbor', year: 1999 },
  ]);
});

test('takes the birth of a child as a probable place of a deceased parent', () => {
  const deduced = lifeEvents('grandfather').find(({ fact }) => fact == null);
  expect(deduced).toMatchObject({ isProbable: true, label: 'Nascimento de Beto' });
  expect(lifeEvents('father').map(({ placeId }) => placeId)).toStrictEqual(['valley']);
});

test('knows that the mother was at the documented birth of a child', () => {
  const parents = { father: 'father', mother: 'aunt' };
  const born = { ...personOf('child'), ...parents, proof: Proof.CERTIFICATE };
  const mother = { ...personOf('aunt'), children: ['child'], isDeceased: true };
  const late = { ...personOf('father'), isDeceased: true };
  const withBirth = (child: Person): Family => {
    const people = [mapFamily.people.filter(({ id }) => id === 'grandfather'), child, mother, late];
    return { ...mapFamily, people: people.flat() };
  };
  setFamily(withBirth(born));
  expect(deducedDoubts('aunt')).toStrictEqual([false]);
  expect(deducedDoubts('father')).toStrictEqual([true]);
  setFamily(withBirth({ ...born, parentageProof: Proof.PROBABLE }));
  expect(deducedDoubts('aunt')).toStrictEqual([true]);
});

test('takes the oldest child of a city first, also with a former spouse', () => {
  const uncle = { ...personOf('father'), birth: '07/08/1965', id: 'uncle', name: 'Caio Lago' };
  const parent = {
    ...personOf('grandfather'),
    children: ['father', 'uncle'],
    id: 'parent',
    relationships: [formerSpouseOf('grandmother')],
  };
  setFamily({ ...mapFamily, people: [mapFamily.people, uncle, parent].flat() });
  const deduced = lifeEvents('parent').filter(({ fact }) => fact == null);
  expect(deduced.map(({ date, placeId }) => [placeId, date])).toStrictEqual([
    ['valley', '07/08/1965'],
  ]);
});

test('reads the year of a home from its label and keeps the undated birth first', () => {
  const events = lifeEvents('grandmother').map(({ placeId, year }) => [placeId, String(year)]);
  expect(events).toStrictEqual([
    ['shore', 'null'],
    ['valley', '1962'],
  ]);
  expect(lifeEvents('child').map(({ year }) => String(year))).toStrictEqual(['2001', 'null']);
});

test('counts the places of birth', () => {
  expect(birthPlaceCount('child')).toBe(1);
  expect(birthPlaceCount('aunt')).toBe(0);
  expect(lifeEvents('stranger')).toStrictEqual([]);
});

test('calls a birth without a date by the word that the page of the person uses', () => {
  const places = [{ fact: LifeFact.BIRTH, label: 'Naturalidade', place: 'Porto' }];
  const labelOf = (birth: string): string | undefined => {
    setFamily(familyWithPerson('aunt', { birth, places, shortBirth: '' }));
    return lifeEvents('aunt').find(({ fact }) => fact === LifeFact.BIRTH)?.label;
  };
  expect(labelOf('02/03/1901, Porto')).toBe('Nascimento');
  expect(labelOf('Natural de Porto')).toBe('Naturalidade');
});
