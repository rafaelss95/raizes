import type { Person } from '#source/client/family/family-types';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { Evidence, Proof } from '#source/client/family/family-types';
import { parentIds } from '#source/client/family/relatives';

export enum LinkLevel {
  DOCUMENT = 'document',
  FAMILY = 'family',
  PROBABLE = 'probable',
  VERY_PROBABLE = 'very-probable',
}

const evidenceLevels = {
  [Evidence.BOOK]: LinkLevel.PROBABLE,
  [Evidence.COPY]: LinkLevel.VERY_PROBABLE,
  [Evidence.PAPERS]: LinkLevel.PROBABLE,
} satisfies Record<Evidence, WeakLevel>;

export function firmLevel(childId: string): LinkLevel {
  return parentageLevel(childId) ?? LinkLevel.DOCUMENT;
}

export function isWeakLink(childId: string): boolean {
  return isWeakLevel(parentageLevel(childId));
}

export function isWeakLevel(level: LinkLevel | null): level is WeakLevel {
  switch (level) {
    case LinkLevel.DOCUMENT:
    case LinkLevel.FAMILY:
      return false;
    case LinkLevel.PROBABLE:
    case LinkLevel.VERY_PROBABLE:
      return true;
    case null:
      return false;
  }
}

export function isWeakLinkBetween(parentId: string, childId: string): boolean {
  return weakLevelBetween(parentId, childId) != null;
}

export function isWeakSibling(oneId: string, otherId: string): boolean {
  return weakSiblingLevel(oneId, otherId) != null;
}

export function weakLevelBetween(parentId: string, childId: string): WeakLevel | null {
  const level = parentLevel(parentId, childId);
  return isWeakLevel(level) ? level : weakSiblingLevel(parentId, childId);
}

export function weakSiblingLevel(oneId: string, otherId: string): WeakLevel | null {
  const pairs = [
    [findPerson(oneId), otherId],
    [findPerson(otherId), oneId],
  ] as const;
  const levels = pairs.flatMap(([person, siblingId]) => {
    const isListed = person?.siblings?.includes(siblingId) === true;
    const level = isListed && person.siblingProof != null ? levelOf(person.siblingProof) : null;
    return isWeakLevel(level) ? [level] : [];
  });
  return levels.at(0) ?? null;
}

export function parentageLevel(id: string): LinkLevel | null {
  const person = findPerson(id);
  const isClosed = isGuest() && person?.isDeceased !== true;
  if (person == null || isClosed || parentIds(id).length === 0) {
    return null;
  }
  const level = writtenLevel(person);
  const isToldByFamily = parentIds(id).every((parentId) => parentId === person.familyParent);
  return isWeakLevel(level) && isToldByFamily ? LinkLevel.FAMILY : level;
}

export function parentLevel(parentId: string, childId: string): LinkLevel | null {
  const level = parentageLevel(childId);
  if (level == null || !parentIds(childId).includes(parentId)) {
    return null;
  }
  const isToldByFamily = findPerson(childId)?.familyParent === parentId;
  return isWeakLevel(level) && isToldByFamily ? LinkLevel.FAMILY : level;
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
      return LinkLevel.VERY_PROBABLE;
    case Proof.ORIGINAL:
      return LinkLevel.DOCUMENT;
    case Proof.PROBABLE:
      return LinkLevel.PROBABLE;
  }
}

function writtenLevel({ parentageEvidence, parentageProof, proof }: Person): LinkLevel {
  const level = levelOf(parentageProof ?? proof);
  return isWeakLevel(level) && parentageEvidence != null
    ? evidenceLevels[parentageEvidence]
    : level;
}

export type WeakLevel = LinkLevel.PROBABLE | LinkLevel.VERY_PROBABLE;
