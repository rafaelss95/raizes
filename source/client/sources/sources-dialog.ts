import type { SourceSection } from '#source/client/sources/source-list';
import { pageAction } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { isSourceMatch, SourceKind, sourceSections } from '#source/client/sources/source-list';
import { sourcesHtml } from '#source/client/sources/sources-html';
import { sourceCountText } from '#source/client/texts/sources-texts';

const shown: ShownSources = { hasPictureOnly: false, sections: [] };

export function drawSources(): void {
  const sections = sourceSections();
  const kinds = new Set(sections.flatMap(({ sources }) => sources.map(({ kind }) => kind)));
  Object.assign(shown, { hasPictureOnly: false, sections });
  searchField().value = '';
  bodyElement().innerHTML = sourcesHtml(sections);
  elementOf('sources-tools', HTMLElement).hidden = sections.length === 0;
  pictureFilter().hidden = !kinds.has(SourceKind.DOCUMENTS) || kinds.size === 1;
  showMatches();
}

export function startSources(): void {
  searchField().addEventListener('input', filterSources);
  pictureFilter().addEventListener('click', () => {
    shown.hasPictureOnly = !shown.hasPictureOnly;
    filterSources();
  });
  bodyElement().addEventListener('click', (event) => {
    const id = closestElement(event, '[data-document]')?.dataset.document;
    if (id != null) {
      pageAction('openDocument')(id);
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('sources-body', HTMLElement);
}

function filterSources(): void {
  showMatches();
  bodyElement().scrollTop = 0;
}

function pictureFilter(): HTMLElement {
  return elementOf('sources-picture-filter', HTMLElement);
}

function searchField(): HTMLInputElement {
  return elementOf('sources-search', HTMLInputElement);
}

function showMatches(): void {
  const { hasPictureOnly, sections } = shown;
  const filter = { hasPictureOnly, query: searchField().value.trim() };
  const visibleEntries = [...bodyElement().querySelectorAll('section')].map((section, index) => {
    const sources = sections[index]?.sources ?? [];
    const matches = sources.map((source) => isSourceMatch(source, filter));
    for (const [place, entry] of [...section.querySelectorAll('[data-source]')].entries()) {
      entry.toggleAttribute('hidden', matches[place] !== true);
    }
    const visible = matches.filter(Boolean);
    section.toggleAttribute('hidden', visible.length === 0);
    return visible;
  });
  const total = visibleEntries.flat().length;
  pictureFilter().setAttribute('aria-pressed', String(hasPictureOnly));
  elementOf('sources-count', HTMLElement).textContent = sourceCountText(total);
  elementOf('sources-empty', HTMLElement).toggleAttribute('hidden', total > 0);
}

type ShownSources = { hasPictureOnly: boolean; sections: ReadonlyArray<SourceSection> };
