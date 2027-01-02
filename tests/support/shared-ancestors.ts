import type { Family, Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { spouseOf } from '#tests/support/relationships';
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
const parentsOfSisters = new Map([
  ...parentsByPerson,
  ['second-wife', ['old-father', 'old-mother']],
  ['sister', ['old-father', 'old-mother']],
]);
const parentsAcrossUnions = new Map([
  ['child', ['father', 'mother']],
  ['father', ['elder', 'first-wife']],
  ['mother', ['elder', 'second-husband']],
  ['half-sibling', ['first-wife', 'second-husband']],
]);

export function cousinsWith(changes: Readonly<Record<string, Partial<Person>>>): Family {
  const family = familyOfCousins();
  const people = family.people.map((person) => ({ ...person, ...changes[person.id] }));
  return { ...family, people };
}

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

export function familyWithMarriedCollaterals(): Family {
  const parents = new Map([...parentsOfSisters, ['cousin', ['third-brother', 'sister']]]);
  return familyFrom(parents, spousesOf(['third-brother', 'sister']));
}

export function familyWithMarriedCousins(): Family {
  const parents = new Map([
    ...parentsByPerson,
    ['cousin', ['third-brother', 'third-wife']],
    ['daughter', ['child', 'cousin']],
  ]);
  return familyFrom(parents, spousesOf(['child', 'cousin'], ['third-brother', 'third-wife']));
}

export function familyWithRelatedHalfSibling(): Family {
  const parents = new Map([
    ...parentsOfSisters,
    ['father', ['elder', 'elder-wife']],
    ['half-sibling', ['elder', 'sister']],
  ]);
  return familyFrom(
    parents,
    new Map([
      ['elder', ['elder-wife', 'sister']],
      ['sister', ['elder']],
    ]),
  );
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
    const [father, mother] = parents.get(id) ?? [];
    const person: Person = {
      children: [...parents].flatMap(([child, ofChild]) => (ofChild.includes(id) ? [child] : [])),
      generation: 1,
      id,
      links: [],
      name: 'Ana Lago',
      notes: [],
      proof: id === 'elder' ? Proof.INDEXED : Proof.FAMILY,
      relationships: (spouses.get(id) ?? []).map((spouse) => spouseOf(spouse)),
      shortBirth: '',
    };
    return Object.assign(person, father != null && { father }, mother != null && { mother });
  });
  return { ...sampleFamily, branches: [], people };
}

function spousesOf(...couples: ReadonlyArray<readonly [string, string]>): PeopleById {
  return new Map(
    couples.flatMap(([one, other]) => [
      [one, [other]],
      [other, [one]],
    ]),
  );
}

type PeopleById = ReadonlyMap<string, ReadonlyArray<string>>;
