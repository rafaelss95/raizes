import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { ArchiveItem } from '#source/client/archive/archive-items';
import type { FilterChoices } from '#source/client/controls/filter-choices';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { archiveItems, itemPeople } from '#source/client/archive/archive-items';
import { choicesIn, isChosen } from '#source/client/controls/filter-choices';
import { allBranchIds, branchesOf } from '#source/client/family/branches';
import { isGuest } from '#source/client/family/family-store';
import { newDocuments } from '#source/client/family/new-items';
import { centuryOf, NewsState, UnknownTrait } from '#source/client/family/person-traits';
import {
  Certainty,
  PaperGroup,
  paperGroupOf,
  PictureKind,
} from '#source/client/texts/archive-texts';

const YEAR_PATTERN = /\d{4}/u;
export const wholeArchive: ArchiveFilter = {
  branches: null,
  certainties: null,
  eras: null,
  groups: null,
  ids: null,
  news: null,
  pictures: null,
};
const valueReaders = {
  branches: (item): ReadonlyArray<string> => itemPeople(item).flatMap((id) => branchesOf(id) ?? []),
  certainties: ({ documents }): ReadonlyArray<string> => [
    documents.some(({ isClue }) => isClue === true) ? Certainty.CLUE : Certainty.SURE,
  ],
  eras: ({ main }): ReadonlyArray<string> => [eraOf(main.year)],
  groups: ({ main }): ReadonlyArray<string> => [paperGroupOf(main.kind)],
  ids: itemPeople,
  news: ({ documents }): ReadonlyArray<string> => [
    documents.some(({ id }) => newDocuments.has(id)) ? NewsState.NEW : NewsState.SEEN,
  ],
  pictures: ({ documents }): ReadonlyArray<string> => [
    documents.length === 0 ? PictureKind.INDEXED : PictureKind.PICTURED,
  ],
} satisfies Record<keyof ArchiveFilter, (item: ArchiveItem) => ReadonlyArray<string>>;
const filterKeys = [
  'branches',
  'certainties',
  'eras',
  'groups',
  'ids',
  'news',
  'pictures',
] as const satisfies ReadonlyArray<keyof ArchiveFilter>;

export function archiveFilterFrom(value: string): ArchiveFilter {
  const parts = value.split(VALUE_SEPARATOR);
  const eras = new Set(archiveItems().map(({ main }) => eraOf(main.year)));
  return {
    branches: choicesIn(parts, allBranchIds()),
    certainties: choicesIn(parts, Object.values(Certainty)),
    eras: choicesIn(parts, [...eras]),
    groups: choicesIn(parts, Object.values(PaperGroup)),
    ids: null,
    news: isGuest() ? null : choicesIn(parts, Object.values(NewsState)),
    pictures: choicesIn(parts, Object.values(PictureKind)),
  };
}

export function archiveFilterValue(filter: ArchiveFilter): string {
  const { branches, certainties, eras, groups, news, pictures } = filter;
  return [groups, eras, branches, certainties, pictures, news]
    .flatMap((choices) => choices ?? [])
    .join(VALUE_SEPARATOR);
}

export function isInArchiveFilter(item: ArchiveItem, filter: ArchiveFilter): boolean {
  return filterKeys.every((key) => isChosen(filter[key], valueReaders[key](item)));
}

export function valueCounts(key: keyof ArchiveFilter): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const item of archiveItems()) {
    for (const value of new Set(valueReaders[key](item))) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return counts;
}

function eraOf(writtenYear: string): string {
  const [year = null] = YEAR_PATTERN.exec(writtenYear) ?? [];
  return year == null ? UnknownTrait.DATE : centuryOf(numberFrom(year));
}

export type ArchiveFilter = {
  branches: FilterChoices;
  certainties: FilterChoices;
  eras: FilterChoices;
  groups: FilterChoices;
  ids: FilterChoices;
  news: FilterChoices;
  pictures: FilterChoices;
};
