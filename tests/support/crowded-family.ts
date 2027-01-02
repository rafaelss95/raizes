import type { Family, Person } from '#source/client/family/family-types';
import { Proof, Sex } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { seededNoise } from '#source/client/motion/seeded-noise';
import { spouseOf } from '#tests/support/relationships';
import { wideFamily } from '#tests/support/wide-family';

const COUPLES_ADDED_BY_LEVEL = 3;
const COUPLES_IN_WIDEST_LEVEL = 34;
const MOST_SIBLINGS = 5;
const SKIPPING_SHARE = 0.1;
const STEP_OF_PARENTS = 7;
const WEAK_SHARE = 0.16;
const firstNames = ['Alma', 'Bartolomeu', 'Celina', 'Davi', 'Esmeralda', 'Fausto', 'Gilda'];
const surnames = ['de Almeida Rocha', 'Prado', 'da Conceição Duna'];

export function crowdedFamily(levelCount: number): Family {
  const levels = Array.from({ length: levelCount }, (_level, level) =>
    Math.min(
      level * COUPLES_ADDED_BY_LEVEL + 1,
      (levelCount - level) * COUPLES_ADDED_BY_LEVEL,
      COUPLES_IN_WIDEST_LEVEL,
    ),
  );
  const people = levels.flatMap((count, level) =>
    Array.from({ length: count }, (_couple, couple) => coupleAt({ couple, level }, levels)).flat(),
  );
  const links = people.flatMap(({ father, id, mother }) =>
    [father, mother].flatMap((parent) => (parent == null ? [] : [{ id, parent }])),
  );
  const childrenOf = groupedBy(links, ({ parent }) => parent);
  return {
    ...wideFamily,
    branches: wideFamily.branches.map((branch, index) =>
      basedOn(branch, index === 0 ? 'man-0-0' : 'woman-0-0'),
    ),
    people: people.map((person) =>
      Object.assign(person, { children: (childrenOf.get(person.id) ?? []).map(({ id }) => id) }),
    ),
    startPersonId: 'sibling-0-0-0',
  };
}

function basedOn(branch: Branch, id: string): Branch {
  return { ...branch, basePeople: [id] };
}

function coupleAt(place: CouplePlace, levels: ReadonlyArray<number>): ReadonlyArray<Person> {
  const name = `${place.level}-${place.couple}`;
  const [man, woman] = [`man-${name}`, `woman-${name}`];
  const count = levels[place.level] ?? 0;
  const siblingCount = Math.ceil(seededNoise('siblings', place.couple) * MOST_SIBLINGS);
  return [
    {
      ...personAt(man, place.couple),
      ...parentsOf(place, levels),
      relationships: [spouseOf(woman)],
      sex: Sex.MALE,
    },
    {
      ...personAt(woman, place.couple + count),
      ...parentsOf({ ...place, couple: place.couple + count }, levels),
      relationships: [spouseOf(man)],
      sex: Sex.FEMALE,
    },
    Array.from({ length: place.level === 0 ? 1 : siblingCount }, (_sibling, index) => ({
      ...personAt(`sibling-${name}-${index}`, place.couple + index),
      father: man,
      mother: woman,
    })),
  ].flat();
}

function parentsOf({ couple, level }: CouplePlace, levels: ReadonlyArray<number>): Partial<Person> {
  const isSkipping = seededNoise(`skipping ${level}`, couple) < SKIPPING_SHARE;
  const parentLevel = level + (isSkipping ? 1 : 0) + 1;
  const count = levels[parentLevel];
  if (count == null) {
    return {};
  }
  const isWeak = seededNoise(`weak ${level}`, couple) < WEAK_SHARE;
  const name = `${parentLevel}-${(couple * STEP_OF_PARENTS + level) % count}`;
  return {
    father: `man-${name}`,
    mother: `woman-${name}`,
    parentageProof: isWeak ? Proof.BOOK : Proof.CERTIFICATE,
  };
}

function personAt(id: string, place: number): Person {
  const firstName = firstNames[place % firstNames.length] ?? '';
  const surname = surnames[place % surnames.length] ?? '';
  return {
    children: [],
    generation: 1,
    id,
    links: [],
    name: `${firstName} ${surname}`,
    notes: [],
    proof: Proof.CERTIFICATE,
    relationships: [],
    shortBirth: '1850',
  };
}

type Branch = Family['branches'][number];

type CouplePlace = { couple: number; level: number };
