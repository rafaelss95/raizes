import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { DocumentRole } from '#source/client/family/document-record';
import { citedPerson } from '#tests/support/recorded-document';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

export const baptism = {
  ...sampleDocument,
  id: 'baptism',
  kind: 'Batismo',
  ownerIds: ['child'],
  people: ['child'],
  record: {
    facts: [],
    people: [
      citedPerson('girl', { match: { personId: 'child' }, role: DocumentRole.CHILD }),
      citedPerson('man', { match: { personId: 'father' }, of: 'girl', role: DocumentRole.FATHER }),
      citedPerson('lady', { match: { personId: 'mother' }, of: 'girl', role: DocumentRole.MOTHER }),
    ],
  },
  title: 'Batismo de Ana',
  year: '2001',
} satisfies FamilyDocument;
export const inventory = {
  ...sampleDocument,
  id: 'inventory',
  kind: 'Inventário',
  ownerIds: ['grandfather'],
  people: ['grandfather'],
  title: 'Inventário de Gil',
  year: '1999',
} satisfies FamilyDocument;
const letter = {
  ...sampleDocument,
  id: 'letter',
  kind: 'Inventário',
  ownerIds: ['companion'],
  people: ['companion'],
  title: 'Carta de Fabio',
  year: '1980',
} satisfies FamilyDocument;
export const bookFamily: Family = { ...sceneFamily, documents: [baptism, inventory, letter] };
