import type { Family } from '#source/client/family/family-types';
import type { RemovableRelative } from '#source/client/tree-changes/link-removal';
import { unlinkTexts } from '#source/client/texts/unlink-texts';
import { RelativeKind } from '#source/client/tree-changes/link-removal';

const ID_SEPARATOR = ',';
const PARENT_COUNT = 2;
const kindTexts = {
  [RelativeKind.FATHER]: unlinkTexts.father,
  [RelativeKind.MOTHER]: unlinkTexts.mother,
  [RelativeKind.SIBLING]: unlinkTexts.sibling,
} satisfies Record<RelativeKind, string>;

export function chosenIds(value: string): ReadonlyArray<string> {
  return value.split(ID_SEPARATOR).filter((id) => id.length > 0);
}

export function linkChoices(
  relatives: ReadonlyArray<RemovableRelative>,
  { people }: Family,
): ReadonlyArray<LinkChoice> {
  const names = new Map(people.map(({ id, name }) => [id, name]));
  const parentIds = relatives.flatMap(({ id, kind }) => (isParent(kind) ? [id] : []));
  const single = relatives.map(({ id, kind }): LinkChoice => [
    id,
    `${kindTexts[kind]}: ${names.get(id) ?? ''}`,
  ]);
  return parentIds.length < PARENT_COUNT
    ? single
    : [[parentIds.join(ID_SEPARATOR), unlinkTexts.bothParents], ...single];
}

function isParent(kind: RelativeKind): boolean {
  switch (kind) {
    case RelativeKind.FATHER:
    case RelativeKind.MOTHER:
      return true;
    case RelativeKind.SIBLING:
      return false;
  }
}

export type LinkChoice = readonly [string, string];
