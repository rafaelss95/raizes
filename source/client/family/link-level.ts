import { findPerson, isGuest } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { parentIds } from '#source/client/family/relatives';

export enum LinkLevel {
  DOCUMENT = 'document',
  FAMILY = 'family',
  PROBABLE = 'probable',
}

export function firmLevel(childId: string): LinkLevel {
  return parentageLevel(childId) ?? LinkLevel.DOCUMENT;
}

export function isWeakLink(childId: string): boolean {
  return parentageLevel(childId) === LinkLevel.PROBABLE;
}

export function isWeakLinkBetween(parentId: string, childId: string): boolean {
  return parentLevel(parentId, childId) === LinkLevel.PROBABLE;
}

export function parentageLevel(id: string): LinkLevel | null {
  const person = findPerson(id);
  const isClosed = isGuest() && person?.isDeceased !== true;
  return person == null || isClosed || parentIds(id).length === 0
    ? null
    : levelOf(person.parentageProof ?? person.proof);
}

export function parentLevel(parentId: string, childId: string): LinkLevel | null {
  const level = parentageLevel(childId);
  if (level == null || !parentIds(childId).includes(parentId)) {
    return null;
  }
  const isToldByFamily = findPerson(childId)?.familyParent === parentId;
  return level === LinkLevel.PROBABLE && isToldByFamily ? LinkLevel.FAMILY : level;
}

export function levelOf(proof: Proof): LinkLevel {
  switch (proof) {
    case Proof.BOOK:
      return LinkLevel.PROBABLE;
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
      return LinkLevel.DOCUMENT;
    case Proof.FAMILY:
      return LinkLevel.FAMILY;
    case Proof.INDEXED:
      return LinkLevel.PROBABLE;
    case Proof.ORIGINAL:
      return LinkLevel.DOCUMENT;
    case Proof.PROBABLE:
      return LinkLevel.PROBABLE;
  }
}
