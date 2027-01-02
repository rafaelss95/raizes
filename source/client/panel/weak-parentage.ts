import type { Person } from '#source/client/family/family-types';
import { parentsNote, siblingNote } from '#source/client/family/link-doubt';
import { isWeakSibling, LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { siblingsWithoutParents } from '#source/client/family/relatives';

export function notesOutsideParentage(person: Person): ReadonlyArray<string> {
  const told = weakerLevel(person.id) == null ? null : parentsNote(person);
  const toldOfSiblings = weakSiblings(person.id).length === 0 ? null : siblingNote(person);
  return person.notes.filter((note) => note !== told && note !== toldOfSiblings);
}

export function weakSiblings(id: string): ReadonlyArray<string> {
  return siblingsWithoutParents(id).filter((siblingId) => isWeakSibling(id, siblingId));
}

export function weakerLevel(id: string): LinkLevel | null {
  const level = parentageLevel(id);
  switch (level) {
    case LinkLevel.DOCUMENT:
      return null;
    case LinkLevel.FAMILY:
    case LinkLevel.PROBABLE:
    case LinkLevel.VERY_PROBABLE:
      return level;
    case null:
      return null;
  }
}
