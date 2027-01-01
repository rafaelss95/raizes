import { expect, test } from 'vitest';
import { Proof } from '#source/client/family/family-types';
import { markedPersonIds, openWholePage } from '#tests/client/app/fakes/whole-page';
import { familyWithPerson } from '#tests/support/scene-family';

const cards = { inside: 'world', part: 'card' };

test('marks nobody while no filter is chosen', () => {
  openWholePage();
  expect(markedPersonIds('filter-hit', cards)).toStrictEqual([]);
  expect(markedPersonIds('on-the-way', cards)).toStrictEqual([]);
});

test('tells the matches from who only links them to the tree', () => {
  const family = familyWithPerson('father', { parentageProof: Proof.PROBABLE });
  openWholePage({ family, search: '?confirmation=probable' });
  expect(markedPersonIds('filter-hit', cards).toSorted()).toStrictEqual([
    'grandfather',
    'grandmother',
  ]);
  expect(markedPersonIds('on-the-way', cards).toSorted()).toStrictEqual(['child', 'father']);
});
