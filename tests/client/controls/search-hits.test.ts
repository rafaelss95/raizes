import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { searchHits } from '#source/client/controls/search-hits';
import { Proof } from '#source/client/family/family-types';

function personWith(changes: NamedPerson & Partial<Person>): Person {
  return {
    children: [],
    generation: 1,
    links: [],
    notes: [],
    proof: Proof.FAMILY,
    relationships: [],
    shortBirth: '',
    ...changes,
  };
}

const people = [
  personWith({ id: 'lia', name: 'Lia Mônica' }),
  personWith({ id: 'monica', name: 'Monica Vale', notes: ['Lived beside the mill'] }),
  personWith({ id: 'eva', name: 'Eva Serra', notes: ['Lia was here'], registry: 'Evangelina' }),
];

test.each([
  { ids: ['monica', 'lia'], searchText: 'MONI' },
  { ids: ['eva'], searchText: 'evang' },
  { ids: ['monica'], searchText: 'mill' },
  { ids: ['lia'], searchText: 'lia' },
  { ids: [], searchText: 'nobody' },
])('finds $ids with "$searchText"', ({ ids, searchText }) => {
  expect(searchHits(people, searchText).map(({ id }) => id)).toStrictEqual(ids);
});

type NamedPerson = { id: string; name: string };
