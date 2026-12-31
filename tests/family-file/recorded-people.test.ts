import { expect, test } from 'vitest';
import type { StoredDocument } from '#source/family-file/stored-family';
import {
  DocumentFactKind,
  DocumentRole,
  MaritalStatus,
} from '#source/client/family/document-record';
import { Proof } from '#source/client/family/family-types';
import { computedFamily } from '#source/family-file/computed-family';
import { citedPeople } from '#source/family-file/recorded-people';
import { citedPerson, recordedDocument } from '#tests/support/recorded-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const baptism = { date: '02/03/1901', kind: DocumentFactKind.BAPTISM, places: [] };

function personIn(id: string, documents: ReadonlyArray<StoredDocument>): unknown {
  const people = [
    storedPerson('child', { father: 'father', mother: 'mother' }),
    ...['father', 'mother', 'aunt'].map((personId) => storedPerson(personId)),
  ];
  return computedFamily(storedFamilyWith({ documents, people })).people.find(
    (person) => person.id === id,
  );
}

function matched(
  id: string,
  role: DocumentRole,
  isProbable = false,
): ReturnType<typeof citedPerson> {
  const match = { personId: id, ...(isProbable && { isProbable, reason: 'Same name' }) };
  return citedPerson(id, { match, of: 'child', role });
}

test('lists who a document cites for certain, after who someone wrote', () => {
  const people = [
    matched('child', DocumentRole.BAPTIZED),
    matched('father', DocumentRole.FATHER),
    matched('aunt', DocumentRole.GODMOTHER, true),
    citedPerson('priest'),
  ];
  const written = { people: ['mother', 'child'] };
  expect(citedPeople(recordedDocument(people, written))).toStrictEqual([
    'mother',
    'child',
    'father',
  ]);
  expect(citedPeople(recordedDocument(people, { ...written, isClue: true }))).toStrictEqual([
    'mother',
    'child',
  ]);
});

test('finds the godparents of the child, in the tree or outside it', () => {
  const people = [
    matched('child', DocumentRole.BAPTIZED),
    citedPerson('Rui', {
      maritalStatus: MaritalStatus.WIDOWED,
      of: 'child',
      role: DocumentRole.GODFATHER,
    }),
    matched('aunt', DocumentRole.GODMOTHER),
  ];
  expect(personIn('child', [recordedDocument(people)])).toMatchObject({
    godparents: [{ name: 'Rui', note: 'Viúvo.' }, { personId: 'aunt' }],
  });
  expect(personIn('aunt', [recordedDocument(people)])).not.toHaveProperty('godchildren');
});

test('finds the godchildren who are outside the tree, with their parents', () => {
  const people = [
    citedPerson('child', { role: DocumentRole.BAPTIZED }),
    citedPerson('Lia', { of: 'child', role: DocumentRole.MOTHER }),
    matched('aunt', DocumentRole.GODMOTHER),
  ];
  expect(personIn('aunt', [recordedDocument(people, { facts: [baptism] })])).toMatchObject({
    godchildren: [{ name: 'child', note: 'Pais: Lia. Batismo em 02/03/1901.' }],
  });
});

test('proves the parents only when one document names both', () => {
  const child = matched('child', DocumentRole.BAPTIZED);
  const father = matched('father', DocumentRole.FATHER);
  const mother = matched('mother', DocumentRole.MOTHER);
  expect(personIn('child', [recordedDocument([child, father, mother])])).toMatchObject({
    parentageProof: Proof.DOCUMENT,
  });
  expect(
    personIn('child', [recordedDocument([child, father]), recordedDocument([child, mother])]),
  ).not.toHaveProperty('parentageProof');
});
