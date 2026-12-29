import type { Family, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const parentsByPerson = new Map([
  ['child', ['father', 'mother']],
  ['father', ['first-brother', 'first-wife']],
  ['mother', ['second-brother', 'second-wife']],
  ['first-brother', ['elder', 'elder-wife']],
  ['second-brother', ['elder', 'elder-wife']],
  ['third-brother', ['elder', 'elder-wife']],
  ['late-uncle', ['late-elder', 'late-wife']],
]);
const parentsAcrossUnions = new Map([
  ['child', ['father', 'mother']],
  ['father', ['elder', 'first-wife']],
  ['mother', ['elder', 'second-husband']],
  ['half-sibling', ['first-wife', 'second-husband']],
]);

export function familyOfCousins(): Family {
  return familyFrom(parentsByPerson);
}

export function familyWithDistantHalfSibling(): Family {
  const parents = new Map([
    ...parentsByPerson,
    ['father', ['elder', 'elder-wife']],
    ['half-sibling', ['elder', 'later-wife']],
  ]);
  return familyFrom(parents, new Map([['elder', ['elder-wife', 'later-wife']]]));
}

export function familyWithUnevenLines(): Family {
  return familyFrom(new Map([...parentsByPerson, ['father', ['elder', 'elder-wife']]]));
}

export function familyAcrossUnions(): Family {
  return familyFrom(parentsAcrossUnions);
}

export function familyWithMarriedUncle(): Family {
  const spouses = new Map([
    ['mother', ['third-brother']],
    ['third-brother', ['mother']],
  ]);
  return familyFrom(parentsByPerson, spouses);
}

function familyFrom(parents: PeopleById, spouses: PeopleById = new Map()): Family {
  const everyone = new Set([[...parents.keys()], [...parents.values()].flat()].flat());
  const people = [...everyone].map((id): Person => {
    const [father = '', mother = ''] = parents.get(id) ?? [];
    return {
      children: [...parents].flatMap(([child, ofChild]) => (ofChild.includes(id) ? [child] : [])),
      father,
      generation: 1,
      id,
      links: [],
      mother,
      name: 'Ana Lago',
      notes: [],
      proof: id === 'elder' ? Proof.INDEXED : Proof.FAMILY,
      shortBirth: '',
      spouses: spouses.get(id) ?? [],
    };
  });
  return { ...sampleFamily, branches: [], people };
}

type PeopleById = ReadonlyMap<string, ReadonlyArray<string>>;
