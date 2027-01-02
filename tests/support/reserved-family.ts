import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { SubjectKind } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleDocument, sampleIndexRecord } from '#tests/support/scene-family';

export const livingDocument: FamilyDocument = {
  ...sampleDocument,
  address: 'https://example.test/living',
  id: 'living',
  ownerIds: ['child'],
  people: ['child', 'father'],
  title: 'Birth of Ana Clara',
};
export const deadDocument: FamilyDocument = {
  ...sampleDocument,
  id: 'dead',
  ownerIds: ['grandfather'],
};
const update = { createdAt: '2026-03-04T12:00:00Z', title: 'News' };
export const reservedFamily: Family = {
  ...sampleFamily,
  documents: [livingDocument, deadDocument],
  indexRecords: [{ ...sampleIndexRecord, address: livingDocument.address, title: 'Birth' }],
  updates: [{ ...update, id: 'one', subject: { id: 'living', kind: SubjectKind.DOCUMENT } }],
};
