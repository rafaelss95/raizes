import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import { linkDoubt, siblingNote } from '#source/client/family/link-doubt';
import { parentageLevel, weakSiblingLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { siblingsWithoutParents } from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelTexts } from '#source/client/texts/level-texts';

export function levelReason(person: Person): LevelReason {
  const { id } = person;
  const note = siblingNote(person);
  const isAboutSiblings = parentageLevel(id) == null && note != null;
  const doubt = isAboutSiblings ? confidenceTexts.doubtIn(note) : linkDoubt(person);
  const name = firstName(id);
  const { missing = '', reason = '' } = doubt ?? {};
  const details = [
    reason.length === 0 ? [] : reason,
    missing.length === 0 ? [] : levelTexts.missing(missing),
  ].flat();
  return {
    text: details.join(' '),
    title: isAboutSiblings ? levelTexts.siblingsOf(name) : levelTexts.parentsOf(name),
  };
}

export function toldLevel({ id }: Person): LinkLevel | null {
  const ofSiblings = siblingsWithoutParents(id).flatMap(
    (siblingId) => weakSiblingLevel(id, siblingId) ?? [],
  );
  return parentageLevel(id) ?? ofSiblings.at(0) ?? null;
}

export type LevelReason = { text: string; title: string };
