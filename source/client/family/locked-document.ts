import type { FamilyDocument } from '#source/client/family/family-types';
import { ReservedReach } from '#source/infrastructure/profile-permissions';

function isCitedIn({ ownerIds, people }: CitedPeople, personId: string | null): boolean {
  return personId != null && [ownerIds, people].flat().includes(personId);
}

export function opensReserved(
  document: CitedPeople,
  { isNear, personId, reach }: ReservedReader,
): boolean {
  switch (reach) {
    case ReservedReach.ALL:
      return true;
    case ReservedReach.BRANCH:
      return isCitedIn(document, personId) || isOfBranch(document, isNear);
    case ReservedReach.CITED:
      return isCitedIn(document, personId);
  }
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

function isOfBranch({ ownerIds, people }: CitedPeople, isNear: ReservedReader['isNear']): boolean {
  return ownerIds.length === 0
    ? people.length > 0 && people.every((id) => isNear(id))
    : ownerIds.some((id) => isNear(id));
}

export type CitedPeople = { ownerIds: ReadonlyArray<string>; people: ReadonlyArray<string> };

export type ReservedReader = {
  isNear: (id: string) => boolean;
  personId: string | null;
  reach: ReservedReach;
};
