import type { ArchiveFilter } from '#source/client/archive/archive-filter';
import type { FoundSection } from '#source/client/archive/archive-html';
import type { ArchiveSection } from '#source/client/archive/archive-items';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { archiveFields } from '#source/client/archive/archive-fields';
import {
  archiveFilterFrom,
  archiveFilterValue,
  isInArchiveFilter,
  wholeArchive,
} from '#source/client/archive/archive-filter';
import { archiveList, emptyArchiveHtml } from '#source/client/archive/archive-html';
import {
  archiveItems,
  archiveSections,
  isItemMatch,
  itemHits,
} from '#source/client/archive/archive-items';
import { closestElement } from '#source/client/controls/elements';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { newDocuments } from '#source/client/family/new-items';
import { elementOf } from '#source/client/page/dom';
import { searchedWords } from '#source/client/search/found-words';
import { sourceCountText } from '#source/client/texts/archive-texts';
import { GrowingList, plainSection } from '#source/client/windows/growing-list';
import { showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'archive-modal', name: WindowName.ARCHIVE };
const shown: ShownArchive = { filter: wholeArchive, sections: [] };
const list = new GrowingList(bodyElement);
const panel = new FilterPanel('archive-filters', () =>
  archiveFields(
    () => shown.filter,
    (changes) => showFilter({ ...shown.filter, ...changes }),
  ),
);

export function startArchive(): void {
  registerPageActions({ openArchive });
  startSheet(sheet, openArchive);
  searchField().addEventListener('input', filterArchive);
  elementOf('archive-clear', HTMLElement).addEventListener('click', () => openArchive());
  elementOf('archive-compare', HTMLElement).addEventListener('click', () =>
    pageAction('openCompare')(),
  );
  bodyElement().addEventListener('click', (event) => {
    const id = closestElement(event, '[data-document]')?.dataset.document;
    if (id != null) {
      pageAction('openDocument')(id, { searchText: searchField().value });
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('archive-body', HTMLElement);
}

function filterArchive(): void {
  showMatches();
  bodyElement().scrollTop = 0;
}

function openArchive(value = ''): void {
  newDocuments.refresh();
  Object.assign(shown, {
    filter: archiveFilterFrom(value),
    sections: archiveSections(archiveItems()),
  });
  searchField().value = '';
  elementOf('archive-tools', HTMLElement).hidden = shown.sections.length === 0;
  panel.draw();
  showFilter(shown.filter);
}

function searchField(): HTMLInputElement {
  return elementOf('archive-search', HTMLInputElement);
}

function showFilter(filter: ArchiveFilter): void {
  shown.filter = filter;
  panel.sync();
  showSheet(sheet, archiveFilterValue(filter));
  filterArchive();
}

function foundSections(query: string): ReadonlyArray<FoundSection> {
  const { filter, sections } = shown;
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

function showMatches(): void {
  const { filter, sections } = shown;
  const query = searchField().value.trim();
  const found = foundSections(query);
  const isWhole = query.length === 0 && archiveFilterValue(filter).length === 0;
  const total = found.flatMap(({ items }) => items).length;
  list.draw(
    found.length === 0
      ? [plainSection(emptyArchiveHtml(sections.length === 0))]
      : archiveList(found),
  );
  elementOf('archive-clear', HTMLElement).hidden = isWhole && filter.ids == null;
  elementOf('archive-count', HTMLElement).textContent = sourceCountText(total);
}

type ShownArchive = { filter: ArchiveFilter; sections: ReadonlyArray<ArchiveSection> };
