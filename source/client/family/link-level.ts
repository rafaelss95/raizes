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

export function isUnproven(id: string): boolean {
  return kinshipLevel(id) === LinkLevel.PROBABLE;
}

export function isWeakLink(childId: string): boolean {
  return parentageLevel(childId) === LinkLevel.PROBABLE;
}

export function isWeakLinkBetween(parentId: string, childId: string): boolean {
  return parentLevel(parentId, childId) === LinkLevel.PROBABLE || isWeakSibling(parentId, childId);
}

export function isWeakSibling(oneId: string, otherId: string): boolean {
  const pairs = [
    [findPerson(oneId), otherId],
    [findPerson(otherId), oneId],
  ] as const;
  return pairs.some(
    ([person, siblingId]) =>
      person?.siblingProof != null &&
      levelOf(person.siblingProof) === LinkLevel.PROBABLE &&
      person.siblings?.includes(siblingId) === true,
  );
}

export function kinshipLevel(id: string): LinkLevel | null {
  const siblingProof = findPerson(id)?.siblingProof;
  return parentageLevel(id) ?? (siblingProof == null ? null : levelOf(siblingProof));
}

export function parentageLevel(id: string): LinkLevel | null {
  const person = findPerson(id);
  const isClosed = isGuest() && person?.isDeceased !== true;
  if (person == null || isClosed || parentIds(id).length === 0) {
    return null;
  }
  const level = levelOf(person.parentageProof ?? person.proof);
  const isToldByFamily = parentIds(id).every((parentId) => parentId === person.familyParent);
  return level === LinkLevel.PROBABLE && isToldByFamily ? LinkLevel.FAMILY : level;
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
