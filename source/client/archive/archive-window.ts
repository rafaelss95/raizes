import type { SourceSection } from '#source/client/archive/source-list';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { archiveHtml, excerptsHtml } from '#source/client/archive/archive-html';
import {
  isSourceMatch,
  sourceHits,
  SourceKind,
  sourceSections,
} from '#source/client/archive/source-list';
import { closestElement } from '#source/client/controls/elements';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { elementOf } from '#source/client/page/dom';
import { searchedWords } from '#source/client/search/found-words';
import { sourceCountText } from '#source/client/texts/archive-texts';

const sheet = { element: 'archive-modal', name: WindowName.ARCHIVE };
const shown: ShownArchive = { hasPictureOnly: false, sections: [] };

export function startArchive(): void {
  registerPageActions({ openArchive });
  startSheet(sheet, openArchive);
  searchField().addEventListener('input', filterArchive);
  pictureFilter().addEventListener('click', () => {
    shown.hasPictureOnly = !shown.hasPictureOnly;
    filterArchive();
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

function drawArchive(): void {
  const sections = sourceSections();
  const kinds = new Set(sections.flatMap(({ sources }) => sources.map(({ kind }) => kind)));
  Object.assign(shown, { hasPictureOnly: false, sections });
  searchField().value = '';
  bodyElement().innerHTML = archiveHtml(sections);
  elementOf('archive-tools', HTMLElement).hidden = sections.length === 0;
  pictureFilter().hidden = !kinds.has(SourceKind.DOCUMENTS) || kinds.size === 1;
  showMatches();
}

function filterArchive(): void {
  showMatches();
  bodyElement().scrollTop = 0;
}

function openArchive(): void {
  drawArchive();
  showSheet(sheet);
}

function pictureFilter(): HTMLElement {
  return elementOf('archive-picture-filter', HTMLElement);
}

function searchField(): HTMLInputElement {
  return elementOf('archive-search', HTMLInputElement);
}

function showMatches(): void {
  const { hasPictureOnly, sections } = shown;
  const filter = { hasPictureOnly, query: searchField().value.trim() };
  const searched = searchedWords(filter.query);
  const visibleEntries = [...bodyElement().querySelectorAll('section')].map((section, index) => {
    const sources = sections[index]?.sources ?? [];
    const hits = sources.map((source) => sourceHits(source, searched));
    const matches = sources.map(
      (source, place) => isSourceMatch(source, filter) || (hits[place] ?? []).length > 0,
    );
    for (const [place, excerpts] of [...section.querySelectorAll('[data-excerpts]')].entries()) {
      excerpts.innerHTML = excerptsHtml(hits[place] ?? []);
    }
    for (const [place, entry] of [...section.querySelectorAll('[data-source]')].entries()) {
      entry.toggleAttribute('hidden', matches[place] !== true);
    }
    const visible = matches.filter(Boolean);
    section.toggleAttribute('hidden', visible.length === 0);
    return visible;
  });
  const total = visibleEntries.flat().length;
  pictureFilter().setAttribute('aria-pressed', String(hasPictureOnly));
  elementOf('archive-count', HTMLElement).textContent = sourceCountText(total);
  elementOf('archive-empty', HTMLElement).toggleAttribute('hidden', total > 0);
}

type ShownArchive = { hasPictureOnly: boolean; sections: ReadonlyArray<SourceSection> };
