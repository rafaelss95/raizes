import type { Family, Person } from '#source/client/family/family-types';
import type { AddedPerson, Addition } from '#source/client/tree-changes/change-types';
import { Proof, Sex } from '#source/client/family/family-types';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { Relation } from '#source/client/tree-changes/change-types';
import { personWithFacts } from '#source/client/tree-changes/person-facts';

export function withAddition(family: Family, addition: Addition): Family {
  const { person, relativeId } = addition;
  const relative = family.people.find(({ id }) => id === relativeId);
  if (relative == null || family.people.some(({ id }) => id === person.id)) {
    return family;
  }
  const placed = placedPerson(family, relative, addition);
  if (placed == null) {
    return family;
  }
  const { changes, ...own } = placed;
  const added = { ...newPerson(person, family.places, relative), ...own };
  const people = family.people.map((other) => {
    const change = changes.get(other.id);
    return change == null ? other : { ...other, ...change };
  });
  return { ...family, people: [...people, added] };
}

function asChildOf(
  family: Family,
  parentIds: ReadonlyArray<string>,
  { id, parentageProof }: AddedPerson,
): Placed {
  const parents = family.people.filter((person) => parentIds.includes(person.id));
  const [first] = parents;
  const { father, mother } = parentRoles(family, parents);
  return {
    changes: new Map(parents.map((parent) => [parent.id, { children: [...parent.children, id] }])),
    generation: (first?.generation ?? 0) - 1,
    isCollateral: true,
    ...(father != null && { father: father.id }),
    ...(mother != null && { mother: mother.id }),
    ...(parentageProof != null && { parentageProof }),
  };
}

function asParentOf(
  family: Family,
  child: Person,
  { isCouple, person: { id, notes, parentageProof }, relation }: Addition,
): Placed | null {
  const isFather = relation === Relation.FATHER;
  if ((isFather ? child.father : child.mother) != null) {
    return null;
  }
  const partner = family.people.find(
    (person) => person.id === (isFather ? child.mother : child.father),
  );
  const doubts = notes.filter((note) => confidenceTexts.isAboutParents(note));
  const isPartner = isCouple && partner != null;
  const changes = new Map<string, Partial<Person>>([
    [
      child.id,
      {
        ...(isFather ? { father: id } : { mother: id }),
        ...(parentageProof != null && { parentageProof }),
        ...withDoubts(child, doubts),
      },
    ],
  ]);
  if (isPartner) {
    changes.set(partner.id, { spouses: [...partner.spouses, id] });
  }
  return {
    changes,
    children: [child.id],
    generation: child.generation + 1,
    notes: notes.filter((note) => !doubts.includes(note)),
    sex: isFather ? Sex.MALE : Sex.FEMALE,
    ...(child.isCollateral === true && { isCollateral: true }),
    ...(isPartner && { spouses: [partner.id] }),
  };
}

function asSiblingOf(family: Family, relative: Person, person: AddedPerson): Placed {
  const parentIds = [relative.father, relative.mother].filter((id) => id != null);
  if (parentIds.length > 0) {
    return asChildOf(family, parentIds, person);
  }
  const siblings = [relative.id, ...(relative.siblings ?? [])];
  const changes = family.people.flatMap(({ id, siblings: own = [] }) =>
    siblings.includes(id) ? [[id, { siblings: [...own, person.id] }] as const] : [],
  );
  return {
    changes: new Map(changes),
    generation: relative.generation,
    isCollateral: true,
    siblings,
  };
}

function newPerson(
  { facts, id, isDeceased, name, notes, sex }: AddedPerson,
  places: Family['places'],
  { generation }: Person,
): Person {
  return personWithFacts(
    {
      children: [],
      generation,
      id,
      links: [],
      name,
      notes,
      proof: Proof.FAMILY,
      shortBirth: '',
      spouses: [],
      ...(isDeceased && { isDeceased }),
      ...(sex != null && { sex }),
    },
    facts,
    places,
  );
}

function parentRoles({ people }: Family, parents: ReadonlyArray<Person>): Parents {
  const knownMother = parents.find(
    ({ id, sex }) =>
      sex === Sex.FEMALE || (sex == null && people.some((person) => person.mother === id)),
  );
  const others = parents.filter((parent) => parent !== knownMother);
  const father =
    others.find(
      ({ id, sex }) =>
        sex === Sex.MALE || (sex == null && people.some((person) => person.father === id)),
    ) ?? others.at(0);
  return { father, mother: knownMother ?? others.find((parent) => parent !== father) };
}

function placedPerson(family: Family, relative: Person, addition: Addition): Placed | null {
  const { otherParentId, person, relation } = addition;
  const shared = { generation: relative.generation, isCollateral: true };
  switch (relation) {
    case Relation.CHILD:
      return asChildOf(family, [relative.id, otherParentId ?? relative.id], person);
    case Relation.COMPANION:
      return {
        ...shared,
        changes: new Map(relative.partner == null ? [[relative.id, { partner: person.id }]] : []),
        partner: relative.id,
      };
    case Relation.FATHER:
    case Relation.MOTHER:
      return asParentOf(family, relative, addition);
    case Relation.SIBLING:
      return asSiblingOf(family, relative, person);
    case Relation.SPOUSE:
      return {
        ...shared,
        changes: new Map([[relative.id, { spouses: [...relative.spouses, person.id] }]]),
        spouses: [relative.id],
      };
  }
}

function withDoubts({ notes }: Person, doubts: ReadonlyArray<string>): Partial<Person> {
  const others = notes.filter((note) => !confidenceTexts.isAboutParents(note));
  return doubts.length === 0 ? {} : { notes: [doubts, others].flat() };
}

type Changes = { changes: ReadonlyMap<string, Partial<Person>> };

type Parents = { father: Person | undefined; mother: Person | undefined };

type Placed = Changes & Partial<Person> & Pick<Person, 'generation'>;
