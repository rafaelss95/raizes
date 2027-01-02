import type { ArchiveFilter } from '#source/client/archive/archive-filter';
import type { ArchiveItem, ArchiveSection, ItemHits } from '#source/client/archive/archive-items';
import { isInArchiveFilter } from '#source/client/archive/archive-filter';
import { isItemMatch, itemHits } from '#source/client/archive/archive-items';
import { searchedWords } from '#source/client/search/found-words';

export function foundSections(
  sections: ReadonlyArray<ArchiveSection>,
  filter: ArchiveFilter,
  query: string,
): ReadonlyArray<FoundSection> {
  const searched = searchedWords(query);
  return sections.flatMap(({ items, title }) => {
    const found = items.flatMap((item) => {
      if (!isInArchiveFilter(item, filter)) {
        return [];
      }
      const hits = itemHits(item, searched);
      return hits.length > 0 || isItemMatch(item, query) ? [{ hits, item }] : [];
    });
    return found.length === 0 ? [] : [{ items: found, title }];
  });
}

export type FoundItem = { hits: ItemHits; item: ArchiveItem };

export type FoundSection = { items: ReadonlyArray<FoundItem>; title: string };
