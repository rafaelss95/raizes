import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { sampleFamily } from '#tests/support/sample-family';

const SHEET_SIDE = 3;

export function familyDocument(
  id: string,
  title: string,
  changes: Partial<FamilyDocument> = {},
): FamilyDocument {
  return {
    address: '',
    id,
    kind: 'Batismo',
    location: `Livro de ${id}`,
    modernText: '',
    passages: [],
    people: [],
    personId: '',
    sheets: [
      {
        file: `documents/${id}.webp`,
        height: SHEET_SIDE,
        offset: 0,
        page: [0, 0, SHEET_SIDE, SHEET_SIDE],
        spine: 0,
        width: SHEET_SIDE,
      },
    ],
    thumbnail: '',
    title,
    year: '1900',
    ...changes,
  };
}

export function familyWithDocuments(documents: ReadonlyArray<FamilyDocument>): Family {
  return { ...sampleFamily, documents };
}
