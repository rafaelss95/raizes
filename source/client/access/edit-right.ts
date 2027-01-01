import type { FamilyDocument } from '#source/client/family/family-types';
import {
  actingPersonId,
  currentPermissions,
  currentProfile,
} from '#source/client/access/access-role';
import { sharesBranch } from '#source/client/family/person-scope';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function canCorrectDocument({ ownerIds, people }: FamilyDocument): boolean {
  return canEditPeople([ownerIds, people].flat());
}

export function canEditPeople(ids: ReadonlyArray<string>): boolean {
  return (
    isOwnerProfile(currentProfile()) || (ids.length > 0 && ids.every((id) => canEditPerson(id)))
  );
}

export function canEditPerson(id: string | null): boolean {
  if (isOwnerProfile(currentProfile())) {
    return true;
  }
  const personId = actingPersonId();
  return (
    currentPermissions().canEdit && id != null && personId != null && sharesBranch(personId, id)
  );
}

export function showEditRight(id: string | null): void {
  document.documentElement.toggleAttribute('data-can-edit', canEditPerson(id));
}
