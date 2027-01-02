import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { Addition } from '#source/client/tree-changes/change-types';
import { Proof, Sex } from '#source/client/family/family-types';
import { withAddition } from '#source/client/tree-changes/added-person';
import { Relation } from '#source/client/tree-changes/change-types';
import { companionOf, spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';
import { addedPerson, addition, childAddition } from '#tests/support/tree-entries';

const { id } = addedPerson;

function added(change: Addition, family: Family = sampleFamily): Lookup {
  const { people } = withAddition(family, change);
  return (wanted) => people.find((person) => person.id === wanted);
}

test('adds a child to both parents', () => {
  const personOf = added(childAddition);
  expect(personOf(id)).toMatchObject({
    father: 'grandfather',
    generation: 2,
    mother: 'grandmother',
    parentageProof: Proof.FAMILY,
  });
  expect(personOf('grandfather')?.children).toStrictEqual(['father', id]);
  expect(personOf('grandmother')?.children).toStrictEqual(['father', id]);
});

test('adds a child to a single parent', () => {
  const personOf = added(addition(Relation.CHILD, { relativeId: 'aunt' }));
  expect(personOf(id)?.mother).toBe('aunt');
  expect(personOf(id)?.father).toBeUndefined();
});

test.each([
  { expected: { mother: 'stepmother' }, otherParentId: null, relativeId: 'stepmother' },
  {
    expected: { father: 'father', mother: 'companion' },
    otherParentId: 'father',
    relativeId: 'companion',
  },
  {
    expected: { father: 'companion', mother: 'mother' },
    otherParentId: 'mother',
    relativeId: 'companion',
  },
])('finds the role of $relativeId, whose sex nobody told', ({ expected, ...parents }) => {
  const people = sampleFamily.people.map(({ sex: _sex, ...person }) => person);
  const personOf = added(addition(Relation.CHILD, parents), { ...sampleFamily, people });
  expect(personOf(id)).toMatchObject(expected);
});

test('keeps both parents of the same sex', () => {
  const change = addition(Relation.CHILD, { otherParentId: 'father', relativeId: 'grandfather' });
  expect(added(change)(id)).toMatchObject({ father: 'father', mother: 'grandfather' });
});

test('adds a parent only where there is none', () => {
  const mother = added(addition(Relation.MOTHER));
  expect(mother(id)).toMatchObject({ children: ['grandfather'], generation: 4, sex: Sex.FEMALE });
  expect(mother('grandfather')?.mother).toBe(id);
  expect(withAddition(sampleFamily, addition(Relation.FATHER, { relativeId: 'child' }))).toBe(
    sampleFamily,
  );
});

test('keeps in the child why the new parent is probable', () => {
  const doubt = 'Os pais são prováveis. Só um indício.';
  const notes = [doubt, 'Morava no Porto.'];
  const person = { ...addedPerson, notes, parentageProof: Proof.PROBABLE };
  const personOf = added(addition(Relation.MOTHER, { person }));
  expect(personOf(id)?.notes).toStrictEqual(['Morava no Porto.']);
  expect(personOf('grandfather')?.notes.at(0)).toBe(doubt);
  expect(personOf('grandfather')?.parentageProof).toBe(Proof.PROBABLE);
});

test('marries the new father to the mother who is already there', () => {
  const first = withAddition(sampleFamily, addition(Relation.MOTHER));
  const father = { ...addedPerson, id: 'added-00000002' };
  const change = addition(Relation.FATHER, { isCouple: true, person: father });
  const personOf = added(change, first);
  expect(personOf(father.id)?.relationships).toStrictEqual([spouseOf(id)]);
  expect(personOf(id)?.relationships).toStrictEqual([spouseOf(father.id)]);
});

test('adds a brother with the same parents, or beside who has none', () => {
  const brother = added(addition(Relation.SIBLING, { relativeId: 'father' }));
  expect(brother(id)).toMatchObject({ father: 'grandfather', mother: 'grandmother' });
  const alone = added(addition(Relation.SIBLING, { relativeId: 'aunt' }));
  expect(alone(id)?.siblings).toStrictEqual(['aunt', 'mother']);
  expect(alone('mother')?.siblings).toContain(id);
});

test('adds a spouse and a companion', () => {
  const spouse = added(addition(Relation.SPOUSE, { relativeId: 'half' }));
  expect(spouse('half')?.relationships).toStrictEqual([spouseOf(id)]);
  const companion = added(addition(Relation.COMPANION, { relativeId: 'half' }));
  expect(companion('half')?.relationships).toStrictEqual([companionOf(id)]);
  const second = added(addition(Relation.COMPANION, { relativeId: 'aunt' }));
  expect(second('aunt')?.relationships).toStrictEqual([companionOf('companion'), companionOf(id)]);
  expect(second(id)?.relationships).toStrictEqual([companionOf('aunt')]);
});

test('puts a new spouse before the companions', () => {
  const personOf = added(addition(Relation.SPOUSE, { relativeId: 'aunt' }));
  expect(personOf('aunt')?.relationships).toStrictEqual([spouseOf(id), companionOf('companion')]);
});

test('leaves the family alone when the relative is gone or the person is there', () => {
  const lost = addition(Relation.CHILD, { relativeId: 'nobody' });
  expect(withAddition(sampleFamily, lost)).toBe(sampleFamily);
  const once = withAddition(sampleFamily, childAddition);
  expect(withAddition(once, childAddition)).toBe(once);
});

type Lookup = (id: string) => Person | undefined;
