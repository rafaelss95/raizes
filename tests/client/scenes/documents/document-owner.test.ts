import { beforeEach, expect, test } from 'vitest';
import type { CitedPerson } from '#source/client/family/document-record';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentRole } from '#source/client/family/document-record';
import { personOf, setFamily } from '#source/client/family/family-store';
import { documentOwnerKinship, ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { OwnerRelation, relativeText } from '#source/client/texts/documents-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  setFamily(sceneFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

function citedAs(role: DocumentRole, personId?: string): CitedPerson {
  return {
    id: role,
    name: role,
    places: [],
    role,
    ...(personId != null && { match: { personId } }),
  };
}

test('names the owners of a document', () => {
  expect(documentOwnerKinship(sampleDocument)).toBe('Avós de Ana Clara');
  viewState.rootId = 'father';
  expect(documentOwnerKinship(sampleDocument)).toBe('Pais de Beto');
  setViewer('father');
  expect(documentOwnerKinship(sampleDocument)).toBe('Seus pais');
  viewState.rootId = 'grandfather';
  expect(ownerAndYear({ ...sampleDocument, title: 'Will of Gil' })).toBe('1900');
});

test('speaks to the viewer about the owner', () => {
  setViewer('child');
  expect(documentOwnerKinship(sampleDocument)).toBe('Seus avós');
  const mother = { ...sampleDocument, ownerIds: ['grandmother', 'stepmother'] };
  expect(documentOwnerKinship(mother)).toBe('Sua avó');
});

test('joins two owners with the same kinship', () => {
  setViewer('child');
  const shared = { ...sampleDocument, ownerIds: ['aunt', 'aunt'] };
  expect(documentOwnerKinship(shared)).toBe('Suas tias');
});

test('gives no kinship with someone who is not in the family', () => {
  const will = { ...sampleDocument, title: 'Will of Gil' };
  expect(ownerAndYear({ ...will, ownerIds: [] })).toBe('1900');
  expect(ownerAndYear({ ...will, ownerIds: ['grandfather', 'nobody'] })).toBe(
    'Avô de Ana Clara, 1900',
  );
});

test.each([
  { relation: OwnerRelation.FATHER, role: DocumentRole.FATHER },
  { relation: OwnerRelation.MOTHER, role: DocumentRole.MOTHER },
  { relation: OwnerRelation.CITED, role: DocumentRole.WITNESS },
])('tells who the owner is when the title names a child: $relation', ({ relation, role }) => {
  const people = [citedAs(DocumentRole.BAPTIZED), citedAs(role, 'grandfather')];
  const baptism = {
    ...sampleDocument,
    ownerIds: ['grandfather'],
    record: { facts: [], people },
    title: 'Baptism of Rui',
  };
  const text = relativeText(relation, personOf('grandfather').name, 'avô de Ana Clara');
  expect(ownerAndYear(baptism)).toBe(`${text}, 1900`);
});

test('knows the owner by the one the record is about, however it was written', () => {
  const people = [citedAs(DocumentRole.BAPTIZED, 'grandfather')];
  const baptism = { ...sampleDocument, record: { facts: [], people }, title: 'Baptism of Jil' };
  expect(ownerAndYear(baptism)).toBe('Avós de Ana Clara, 1900');
});
