import type { Family, Person, Relationship } from '#source/client/family/family-types';
import type { AddedPerson, Addition } from '#source/client/tree-changes/change-types';
import { Proof, RelationshipKind, Sex } from '#source/client/family/family-types';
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
    changes.set(partner.id, withRelationship(partner, id, RelationshipKind.SPOUSE));
  }
  return {
    changes,
    children: [child.id],
    generation: child.generation + 1,
    notes: notes.filter((note) => !doubts.includes(note)),
    sex: isFather ? Sex.MALE : Sex.FEMALE,
    ...(child.isCollateral === true && { isCollateral: true }),
    ...(isPartner && { relationships: [{ kind: RelationshipKind.SPOUSE, partnerId: partner.id }] }),
  };
}

function asPartnerOf(relative: Person, { id }: AddedPerson, kind: RelationshipKind): Placed {
  return {
    changes: new Map([[relative.id, withRelationship(relative, id, kind)]]),
    generation: relative.generation,
    isCollateral: true,
    relationships: [{ kind, partnerId: relative.id }],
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

function isCompanion({ kind }: Relationship): boolean {
  return kind === RelationshipKind.COMPANION;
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
      relationships: [],
      shortBirth: '',
      ...(isDeceased && { isDeceased }),
      ...(sex != null && { sex }),
    },
    facts,
    places,
  );
}

function parentRoles({ people }: Family, parents: ReadonlyArray<Person>): Parents {
  const fathers = new Set(people.map((person) => person.father));
  const mothers = new Set(people.map((person) => person.mother));
  const knownMother = parents.find(
    ({ id, sex }) => sex === Sex.FEMALE || (sex == null && mothers.has(id)),
  );
  const others = parents.filter((parent) => parent !== knownMother);
  const father =
    others.find(({ id, sex }) => sex === Sex.MALE || (sex == null && fathers.has(id))) ??
    others.at(0);
  return { father, mother: knownMother ?? others.find((parent) => parent !== father) };
}

function placedPerson(family: Family, relative: Person, addition: Addition): Placed | null {
  const { otherParentId, person, relation } = addition;
  switch (relation) {
    case Relation.CHILD:
      return asChildOf(family, [relative.id, otherParentId ?? relative.id], person);
    case Relation.COMPANION:
      return asPartnerOf(relative, person, RelationshipKind.COMPANION);
    case Relation.FATHER:
    case Relation.MOTHER:
      return asParentOf(family, relative, addition);
    case Relation.SIBLING:
      return asSiblingOf(family, relative, person);
    case Relation.SPOUSE:
      return asPartnerOf(relative, person, RelationshipKind.SPOUSE);
  }
}

function withDoubts({ notes }: Person, doubts: ReadonlyArray<string>): Partial<Person> {
  const others = notes.filter((note) => !confidenceTexts.isAboutParents(note));
  return doubts.length === 0 ? {} : { notes: [doubts, others].flat() };
}

function withRelationship(
  { relationships }: Person,
  partnerId: string,
  kind: RelationshipKind,
): Partial<Person> {
  const all = [...relationships, { kind, partnerId }];
  return {
    relationships: [
      all.filter((own) => !isCompanion(own)),
      all.filter((own) => isCompanion(own)),
    ].flat(),
  };
}

type Changes = { changes: ReadonlyMap<string, Partial<Person>> };

type Parents = { father: Person | undefined; mother: Person | undefined };

type Placed = Changes & Partial<Person> & Pick<Person, 'generation'>;
