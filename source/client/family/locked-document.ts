import type { FamilyDocument } from '#source/client/family/family-types';

export function isCitedIn({ ownerIds, people }: CitedPeople, personId: string | null): boolean {
  return personId != null && [ownerIds, people].flat().includes(personId);
}

export function lockedDocument({ id, kind, ownerIds, year }: FamilyDocument): FamilyDocument {
  return {
    address: '',
    id,
    isLocked: true,
    isReserved: true,
    kind,
    location: '',
    modernText: '',
    ownerIds,
    passages: [],
    people: ownerIds,
    sheets: [],
    thumbnail: '',
    title: kind,
    year,
  };
}

type CitedPeople = { ownerIds: ReadonlyArray<string>; people: ReadonlyArray<string> };
