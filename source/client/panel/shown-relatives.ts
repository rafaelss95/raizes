import type { Person } from '#source/client/family/family-types';
import { countWithWord } from '#source/client/family/count-words';
import { personOf } from '#source/client/family/family-store';
import { RelationshipKind } from '#source/client/family/family-types';
import { siblingNote } from '#source/client/family/link-doubt';
import { isWeakSibling, weakSiblingLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { weakestOf } from '#source/client/family/path-level';
import {
  areCompanions,
  areFormerSpouses,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { capitalized, listedText } from '#source/client/texts/joined-text';

const COUNT_PATTERN = /^\d+ /u;

export function partnersOf({ id, relationships }: Person): Partners {
  const spouses = relationships.flatMap(({ kind, partnerId }) =>
    partnerId == null || kind === RelationshipKind.COMPANION ? [] : [partnerId],
  );
  return {
    companions: partnerIds(id).filter((other) => areCompanions(id, other)),
    current: spouses.filter((spouse) => !areFormerSpouses(id, spouse)),
    former: spouses.filter((spouse) => areFormerSpouses(id, spouse)),
  };
}

export function relativeWord(
  ids: ReadonlyArray<string>,
  masculine: readonly [string, string],
  feminine: readonly [string, string],
): string {
  return capitalized(countWithWord(ids, masculine, feminine).replace(COUNT_PATTERN, ''));
}

export function siblingIds(id: string): ReadonlyArray<string> {
  const ofParents = parentIds(id).flatMap((parent) => personOf(parent).children);
  const known = [...new Set(ofParents)].filter((child) => child !== id);
  return [known, siblingsWithoutParents(id)].flat();
}

export function untoldSiblingsText(person: Person, ids: ReadonlyArray<string>): string | null {
  const weak =
    siblingNote(person) == null ? ids.filter((sibling) => isWeakSibling(person.id, sibling)) : [];
  if (weak.length === 0) {
    return null;
  }
  const levels = weak.flatMap((sibling) => weakSiblingLevel(person.id, sibling) ?? []);
  const names = listedText(weak.map((sibling) => firstName(sibling)));
  return confidenceTexts.siblingLevel(names, confidenceTexts.levels[weakestOf(levels)]);
}

type Partners = {
  companions: ReadonlyArray<string>;
  current: ReadonlyArray<string>;
  former: ReadonlyArray<string>;
};
