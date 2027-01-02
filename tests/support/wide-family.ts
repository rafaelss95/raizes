import type { Family, Person } from '#source/client/family/family-types';
import { FamilySide, Proof, Sex } from '#source/client/family/family-types';
import { spouseOf } from '#tests/support/relationships';
import { sceneFamily } from '#tests/support/scene-family';

const LINE_LENGTH = 127;
const PARENT_COUNT = 2;
const firstNames = ['Alma', 'Caio', 'Celina', 'Davi', 'Elza', 'Fausto', 'Gilda', 'Heitor'];
const sisters = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const surnames = ['Rocha', 'Prado', 'Duna'];
const sideRelatives = [
  { id: 'brother', parents: ['line-2', 'line-3'], sex: Sex.MALE },
  { id: 'nephew', parents: ['brother', null], sex: Sex.MALE },
  { id: 'grandniece', parents: ['nephew', null], sex: Sex.FEMALE },
  { id: 'far-niece', parents: ['grandniece', null], sex: Sex.FEMALE },
  { id: 'aunt', parents: ['line-4', 'line-5'], sex: Sex.FEMALE },
  { id: 'cousin', parents: [null, 'aunt'], sex: Sex.MALE },
  { id: 'cousin-child', parents: ['cousin', null], sex: Sex.MALE },
  { id: 'cousin-grandchild', parents: ['cousin-child', null], sex: Sex.FEMALE },
  { id: 'cousin-descendant', parents: [null, 'cousin-grandchild'], sex: Sex.MALE },
  { id: 'great-aunt', parents: ['line-8', 'line-9'], sex: Sex.FEMALE },
  { id: 'cousin-of-father', parents: [null, 'great-aunt'], sex: Sex.FEMALE },
  { id: 'second-cousin', parents: [null, 'cousin-of-father'], sex: Sex.FEMALE },
  { id: 'old-uncle', parents: ['line-16', 'line-17'], sex: Sex.MALE },
  { id: 'oldest-aunt', parents: ['line-32', 'line-33'], sex: Sex.FEMALE },
  { id: 'spouse', parents: [null, null], sex: Sex.MALE },
  { id: 'first-child', parents: ['spouse', 'line-1'], sex: Sex.FEMALE },
  { id: 'second-child', parents: ['spouse', 'line-1'], sex: Sex.MALE },
  { id: 'grandchild', parents: [null, 'first-child'], sex: Sex.MALE },
  { id: 'great-grandchild', parents: ['grandchild', null], sex: Sex.MALE },
  { id: 'third-below', parents: ['great-grandchild', null], sex: Sex.FEMALE },
  { id: 'fourth-below', parents: [null, 'third-below'], sex: Sex.FEMALE },
  { id: 'fifth-below', parents: [null, 'fourth-below'], sex: Sex.FEMALE },
  { id: 'sixth-below', parents: [null, 'fifth-below'], sex: Sex.FEMALE },
] as const;
const people = [
  lineOfAncestors(),
  sideRelatives.map((relative, index) => sidePerson(relative, index)),
  sisters.map((id, index) =>
    sidePerson({ id, parents: ['second-child', null], sex: Sex.FEMALE }, index),
  ),
].flat();
export const wideFamily: Family = {
  ...sceneFamily,
  branches: [
    {
      basePeople: ['line-4', 'line-5'],
      explanation: 'Father side',
      id: 'rocha',
      name: 'Rocha',
      side: FamilySide.FATHER,
    },
    {
      basePeople: ['line-6', 'line-7'],
      explanation: 'Mother side',
      id: 'duna',
      name: 'Duna',
      side: FamilySide.MOTHER,
    },
  ],
  documents: [],
  meetings: [],
  people: people.map((parent) => Object.assign(parent, { children: childrenOf(parent.id) })),
  startPersonId: 'line-1',
  surnames,
};

function ancestor(index: number): Person {
  const place = index + 1;
  const isMan = place % PARENT_COUNT === 0;
  const partner = isMan ? place + 1 : place - 1;
  const father = place * PARENT_COUNT;
  return {
    ...person(`line-${place}`, index),
    relationships: [spouseOf(place === 1 ? 'spouse' : `line-${partner}`)],
    sex: isMan ? Sex.MALE : Sex.FEMALE,
    ...(father < LINE_LENGTH && { father: `line-${father}`, mother: `line-${father + 1}` }),
  };
}

function childrenOf(id: string): ReadonlyArray<string> {
  return people.flatMap((child) => (child.father === id || child.mother === id ? [child.id] : []));
}

function lineOfAncestors(): ReadonlyArray<Person> {
  return [...Array.from({ length: LINE_LENGTH }).keys()].map((index) => ancestor(index));
}

function person(id: string, index: number): Person {
  const firstName = firstNames[index % firstNames.length] ?? '';
  const surname = surnames[index % surnames.length] ?? '';
  return {
    children: [],
    generation: 1,
    id,
    links: [],
    name: `${firstName} ${surname}`,
    notes: [],
    proof: Proof.FAMILY,
    relationships: [],
    shortBirth: '',
  };
}

function sidePerson({ id, parents: [father, mother], sex }: SideRelative, index: number): Person {
  return {
    ...person(id, index),
    sex,
    ...(father != null && { father }),
    ...(mother != null && { mother }),
  };
}

type SideRelative = {
  id: string;
  parents: readonly [father: string | null, mother: string | null];
  sex: Sex;
};
