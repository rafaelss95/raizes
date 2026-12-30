import { findPerson, isGuest } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { parentIds } from '#source/client/family/relatives';

export enum LinkLevel {
  BOOK = 'book',
  DOCUMENT = 'document',
  FAMILY = 'family',
  PROBABLE = 'probable',
}

export function firmLevel(childId: string): LinkLevel {
  return parentageLevel(childId) ?? LinkLevel.DOCUMENT;
}

export function isWeakLink(childId: string): boolean {
  const level = parentageLevel(childId);
  return level != null && level !== LinkLevel.DOCUMENT;
}

export function isWeakLinkBetween(parentId: string, childId: string): boolean {
  return parentIds(childId).includes(parentId) && isWeakLink(childId);
}

export function parentageLevel(id: string): LinkLevel | null {
  const person = findPerson(id);
  const isClosed = isGuest() && person?.isDeceased !== true;
  return person == null || isClosed || parentIds(id).length === 0
    ? null
    : levelOf(person.parentageProof ?? person.proof);
}

export function levelOf(proof: Proof): LinkLevel {
  switch (proof) {
    case Proof.BOOK:
      return LinkLevel.BOOK;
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
