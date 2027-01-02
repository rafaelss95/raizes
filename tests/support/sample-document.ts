import type { FamilyDocument } from '#source/client/family/family-types';

export function sampleRecord(changes: Partial<FamilyDocument> = {}): FamilyDocument {
  return {
    address: 'https://records.test/1',
    id: 'baptism',
    kind: 'Batismo',
    location: 'Porto',
    modernText: '',
    ownerIds: [],
    passages: [],
    people: [],
    sheets: [],
    thumbnail: 'thumbnail.webp',
    title: 'Baptism of Ana',
    year: '1901',
    ...changes,
  };
}
