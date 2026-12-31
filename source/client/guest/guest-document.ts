import type { FamilyDocument } from '#source/client/family/family-types';

export function openDocument(document: FamilyDocument): FamilyDocument {
  const { address, id, isClue, kind, location, modernText, ownerIds } = document;
  const { passages, people, sheets, summaryLinks, thumbnail, title, todayText, year } = document;
  return {
    address,
    id,
    kind,
    location,
    modernText,
    ownerIds,
    passages,
    people,
    sheets,
    thumbnail,
    title,
    year,
    ...(isClue != null && { isClue }),
    ...(summaryLinks != null && { summaryLinks }),
    ...(todayText != null && { todayText }),
  };
}
