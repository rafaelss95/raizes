import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { isLockedDocument } from '#source/client/family/document-access';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { clueBadgeHtml, thumbnailHtml } from '#source/client/scenes/documents/document-cards';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { excerptHtml, markedHtml } from '#source/client/search/excerpt';
import { foundWords, searchedWords, wordsOf } from '#source/client/search/found-words';
import { searchTexts } from '#source/client/texts/search-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const collator = new Intl.Collator('pt-BR', { numeric: true });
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

function hitExcerptHtml(modernText: string, { found, part, text }: DocumentHit): string {
  switch (part) {
    case FoundPart.SUMMARY:
      return excerptHtml(text, found);
    case FoundPart.TITLE:
      return excerptHtml(modernText, { allWords: [], closest: [] });
    case FoundPart.TODAY:
    case FoundPart.TRANSCRIPTION:
      return excerptHtml(text, found);
  }
}

function hitHtml({ familyDocument, hit }: FoundDocument, searched: SearchedWords): string {
  const { id, modernText, title } = familyDocument;
  const titleWords = foundWords(wordsOf(title), searched)?.allWords ?? [];
  return `<button aria-selected="false" class="search-result found-document" data-found="${id}" id="found-${id}" role="option" tabindex="-1" type="button">${thumbnailHtml(familyDocument, THUMBNAIL_HEIGHT_IN_PIXELS)}<span class="found-text"><b class="found-title">${markedHtml(title, titleWords)}${clueBadgeHtml(familyDocument)}</b><small class="found-year">${escapedHtml(ownerAndYear(familyDocument))}</small><span class="found-excerpt">${hitExcerptHtml(modernText, hit)}</span></span></button>`;
}

function hitsOf(searched: SearchedWords): ReadonlyArray<FoundDocument> {
  return shownDocuments()
    .flatMap((familyDocument) => {
      const hit = isLockedDocument(familyDocument) ? null : documentHit(familyDocument, searched);
      return hit == null ? [] : [{ familyDocument, hit }];
    })
    .toSorted((one, other) => collator.compare(one.familyDocument.year, other.familyDocument.year));
}

function showFoundDocuments(searchText: string, peopleCount: number): void {
  const searched = searchedWords(searchText);
  const hits = hitsOf(searched);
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
    const results = hits.map((hit) => hitHtml(hit, searched));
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

type FoundDocument = { familyDocument: FamilyDocument; hit: DocumentHit };
