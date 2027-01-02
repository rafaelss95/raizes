import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { collectFacts, FactKind } from '#source/client/scenes/timeline/timeline-facts';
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
