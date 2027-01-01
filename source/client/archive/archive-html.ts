import type { ArchiveItem, ItemHits } from '#source/client/archive/archive-items';
import type { FamilyDocument, IndexRecord } from '#source/client/family/family-types';
import type { ListSection } from '#source/client/windows/growing-list';
import { newDocuments } from '#source/client/family/new-items';
import { escapedHtml } from '#source/client/page/dom';
import { documentCardHtml } from '#source/client/scenes/documents/document-cards';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { sheetCount } from '#source/client/scenes/documents/document-sets';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { excerptHtml } from '#source/client/search/excerpt';
import { archiveTexts, documentCountText, titleParts } from '#source/client/texts/archive-texts';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';

const SHOWN_EXCERPT_COUNT = 3;

export function archiveList(sections: ReadonlyArray<FoundSection>): ReadonlyArray<ListSection> {
  return sections.map(({ items, title }) => ({
    closing: '</div></section>',
    opening: `<section><h3 class="archive-heading">${escapedHtml(title)}</h3><div class="source-entries" data-rows>`,
    rows: items.map(
      ({ hits, item }) =>
        (): string =>
          `<div data-source>${itemHtml(item)}<div class="source-excerpts" data-excerpts>${excerptsHtml(hits)}</div></div>`,
    ),
  }));
}

export function emptyArchiveHtml(isWhole: boolean): string {
  const message = isWhole ? archiveTexts.nothingYet : archiveTexts.nothingFound;
  return `<p class="archive-empty" data-element="archive-empty">${message}</p>`;
}

function excerptsHtml(hits: ItemHits): string {
  return hits
    .slice(0, SHOWN_EXCERPT_COUNT)
    .map(
      ({ hit, id }) =>
        `<button class="source-excerpt" data-document="${id}" type="button">${excerptHtml(hit.text, hit.found)}</button>`,
    )
    .join('');
}

function itemHtml({ documents, main }: ArchiveItem): string {
  const [first] = documents;
  return first == null ? recordHtml(main) : setHtml(first, documents);
}

function recordHtml(record: IndexRecord): string {
  const { address, title } = record;
  return `<a class="archive-record document-card" data-record href="${escapedHtml(address)}" rel="noopener" target="_blank"><span class="document-thumbnail" data-picture="${PictureState.BROKEN}"><svg aria-hidden="true" class="missing-picture" viewBox="0 0 24 24"><use class="picture-shape" href="#missing-picture-shape"/></svg></span><span><b class="document-name">${escapedHtml(title)}</b><small class="document-note">${escapedHtml(ownerAndYear(record))}</small><small class="document-note">${archiveTexts.recordNote}</small></span></a>`;
}

function setHtml(first: FamilyDocument, documents: ReadonlyArray<FamilyDocument>): string {
  const count = sheetCount(documents);
  const title = documents.length === 1 ? first.title : titleParts(first.title).stem;
  const note = [ownerAndYear(first), count > 1 ? documentCountText(count) : []].flat().join(', ');
  const isNew = documents.some(({ id }) => newDocuments.has(id));
  return documentCardHtml({ ...first, title }, { badge: isNew ? newcomerTexts.badge : null, note });
}

type FoundItem = { hits: ItemHits; item: ArchiveItem };

export type FoundSection = { items: ReadonlyArray<FoundItem>; title: string };
