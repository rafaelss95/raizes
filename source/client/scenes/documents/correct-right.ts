import type { FamilyDocument } from '#source/client/family/family-types';
import { currentPermissions } from '#source/client/access/access-role';
import { canCorrectDocument } from '#source/client/access/edit-right';
import { isGuest } from '#source/client/family/family-store';

export enum CorrectRight {
  DIRECT = 'direct',
  NONE = 'none',
  SUGGEST = 'suggest',
}

export function correctRight(familyDocument: FamilyDocument): CorrectRight {
  if (isGuest()) {
    return CorrectRight.NONE;
  }
  if (canCorrectDocument(familyDocument)) {
    return CorrectRight.DIRECT;
  }
  return currentPermissions().canSend ? CorrectRight.SUGGEST : CorrectRight.NONE;
}
