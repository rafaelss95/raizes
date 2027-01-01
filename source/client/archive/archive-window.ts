import type { ArchiveFilter } from '#source/client/archive/archive-filter';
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
import { archiveHtml, excerptsHtml } from '#source/client/archive/archive-html';
import {
  archiveItems,
  archiveSections,
  isItemMatch,
  itemHits,
} from '#source/client/archive/archive-items';
import { closestElement } from '#source/client/controls/elements';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { newDocuments } from '#source/client/family/new-items';
import { elementOf } from '#source/client/page/dom';
import { searchedWords } from '#source/client/search/found-words';
import { sourceCountText } from '#source/client/texts/archive-texts';

const sheet = { element: 'archive-modal', name: WindowName.ARCHIVE };
const shown: ShownArchive = { filter: wholeArchive, sections: [] };
const panel = new FilterPanel('archive-filters', () =>
  archiveFields(
    () => shown.filter,
    (changes) => {
      showFilter({ ...shown.filter, ...changes });
    },
  ),
);

export function startArchive(): void {
  registerPageActions({ openArchive });
  startSheet(sheet, openArchive);
  searchField().addEventListener('input', filterArchive);
  elementOf('archive-clear', HTMLElement).addEventListener('click', () => {
    openArchive();
  });
  elementOf('archive-compare', HTMLElement).addEventListener('click', () => {
    pageAction('openCompare')();
  });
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
  bodyElement().innerHTML = archiveHtml(shown.sections);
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

function showMatches(): void {
  const { filter, sections } = shown;
  const query = searchField().value.trim();
  const searched = searchedWords(query);
  let total = 0;
  for (const [index, section] of [...bodyElement().querySelectorAll('section')].entries()) {
    const items = sections[index]?.items ?? [];
    const hits = items.map((item) => itemHits(item, searched));
    const matches = items.map(
      (item, place) =>
        isInArchiveFilter(item, filter) &&
        (isItemMatch(item, query) || (hits[place] ?? []).length > 0),
    );
    for (const [place, excerpts] of [...section.querySelectorAll('[data-excerpts]')].entries()) {
      excerpts.innerHTML = excerptsHtml(hits[place] ?? []);
    }
    for (const [place, entry] of [...section.querySelectorAll('[data-source]')].entries()) {
      entry.toggleAttribute('hidden', matches[place] !== true);
    }
    const count = matches.filter(Boolean).length;
    section.toggleAttribute('hidden', count === 0);
    total += count;
  }
  const isWhole = query.length === 0 && archiveFilterValue(filter).length === 0;
  elementOf('archive-clear', HTMLElement).hidden = isWhole && filter.ids == null;
  elementOf('archive-count', HTMLElement).textContent = sourceCountText(total);
  elementOf('archive-empty', HTMLElement).toggleAttribute('hidden', total > 0);
}

type ShownArchive = { filter: ArchiveFilter; sections: ReadonlyArray<ArchiveSection> };
