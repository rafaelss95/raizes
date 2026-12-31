import type { FamilyDocument } from '#source/client/family/family-types';
import { isAdministrator, isOwner } from '#source/client/access/admin-badge';
import { currentViewerId } from '#source/client/app/viewer';
import { scopeOf } from '#source/client/family/person-scope';

export function canCorrectDocument({ ownerIds, people }: FamilyDocument): boolean {
  const cited = [ownerIds, people].flat();
  return isOwner() || (cited.length > 0 && cited.every((id) => canEditPerson(id)));
}

export function canEditPerson(id: string | null): boolean {
  if (isOwner()) {
    return true;
  }
  const viewerId = currentViewerId();
  if (!isAdministrator() || id == null || viewerId == null) {
    return false;
  }
  const own = new Set(scopeOf(viewerId));
  return scopeOf(id).some((branch) => own.has(branch));
}

export function showEditRight(id: string | null): void {
  document.documentElement.toggleAttribute('data-can-edit', canEditPerson(id));
}
