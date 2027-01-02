import type { FoundDocument } from '#source/client/search/found-documents';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { clueBadgeHtml, thumbnailHtml } from '#source/client/scenes/documents/document-cards';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { piecesHtml } from '#source/client/search/excerpt';
import { foundDocuments } from '#source/client/search/found-documents';
import { searchedWords } from '#source/client/search/found-words';
import { searchTexts } from '#source/client/texts/search-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const jumps = [
  { button: 'search-jump-people', group: 'search-people' },
  { button: 'search-jump-documents', group: 'search-documents' },
] as const;
const THUMBNAIL_HEIGHT_IN_PIXELS = 60;

export function startSearchDocuments(): void {
  registerPageActions({ showFoundDocuments });
  for (const { button, group } of jumps) {
    elementOf(button, HTMLElement).addEventListener('click', () =>
      elementOf(group, HTMLElement).scrollIntoView({ block: 'start' }),
    );
  }
  elementOf('search-documents', HTMLElement).addEventListener('click', (event) => {
    const id = closestElement(event, '[data-found]')?.dataset.found;
    if (id != null) {
      pageAction('openDocument')(id, { searchText: elementOf('search', HTMLInputElement).value });
    }
  });
}

function hitHtml({ excerptPieces, familyDocument, titlePieces }: FoundDocument): string {
  const { id } = familyDocument;
  return `<button aria-selected="false" class="search-result found-document" data-found="${id}" id="found-${id}" role="option" tabindex="-1" type="button">${thumbnailHtml(familyDocument, THUMBNAIL_HEIGHT_IN_PIXELS)}<span class="found-text"><b class="found-title">${piecesHtml(titlePieces)}${clueBadgeHtml(familyDocument)}</b><small class="found-year">${escapedHtml(ownerAndYear(familyDocument))}</small><span class="found-excerpt">${piecesHtml(excerptPieces)}</span></span></button>`;
}

function showFoundDocuments(searchText: string, peopleCount: number): void {
  const hits = foundDocuments(searchedWords(searchText));
  const hasBoth = hits.length > 0 && peopleCount > 0;
  const group = elementOf('search-documents', HTMLElement);
  elementOf('search-jumps', HTMLElement).hidden = !hasBoth;
  if (hasBoth) {
    elementOf('search-jump-people', HTMLElement).textContent = searchTexts.people(peopleCount);
    elementOf('search-jump-documents', HTMLElement).textContent = searchTexts.documents(
      hits.length,
    );
  }
  if (hits.length > 0) {
    const results = hits.map((hit) => hitHtml(hit));
    group.innerHTML = `<h3 class="search-heading" role="presentation">${searchTexts.inDocuments}</h3>${results.join('')}`;
  } else {
    group.innerHTML =
      peopleCount > 0
        ? ''
        : emptyListHtml({
            drawing: EmptyDrawing.LENS,
            hint: searchTexts.emptyHint,
            title: searchTexts.empty,
          });
  }
}
