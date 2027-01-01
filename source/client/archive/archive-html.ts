import type {
  DocumentsSource,
  Source,
  SourceHit,
  SourceSection,
} from '#source/client/archive/source-list';
import type { SourceItem, SourceLink } from '#source/client/family/family-types';
import { SourceKind } from '#source/client/archive/source-list';
import { isReservedDocument } from '#source/client/family/document-access';
import { escapedHtml } from '#source/client/page/dom';
import {
  clueBadgeHtml,
  documentCardHtml,
  ownerAndYear,
  thumbnailHtml,
} from '#source/client/scenes/documents/document-cards';
import { excerptHtml } from '#source/client/search/excerpt';
import { documentCountText, archiveTexts, titleParts } from '#source/client/texts/archive-texts';
import { reservedTitleText } from '#source/client/texts/documents-texts';

const PAGE_HEIGHT_IN_PIXELS = 60;
const SHOWN_EXCERPT_COUNT = 3;

export function archiveHtml(sections: ReadonlyArray<SourceSection>): string {
  const html = sections.map(({ sources, title }) => {
    const entries = sources.map(
      (source) =>
        `<div data-source>${sourceHtml(source)}<div class="source-excerpts" data-excerpts></div></div>`,
    );
    return `<section><h3>${escapedHtml(title)}</h3><div class="source-entries">${entries.join('')}</div></section>`;
  });
  const message = sections.length === 0 ? archiveTexts.nothingYet : archiveTexts.nothingFound;
  const hasDocuments = sections.some(({ sources }) =>
    sources.some(({ kind }) => kind === SourceKind.DOCUMENTS),
  );
  const introduction = hasDocuments
    ? `<p class="archive-introduction">${archiveTexts.introduction}</p>`
    : '';
  return `${introduction}${html.join('')}<p class="archive-empty" data-element="archive-empty">${message}</p>`;
}

export function excerptsHtml(hits: ReadonlyArray<SourceHit>): string {
  return hits
    .slice(0, SHOWN_EXCERPT_COUNT)
    .map(
      ({ hit, id }) =>
        `<button class="source-excerpt" data-document="${id}" type="button">${excerptHtml(hit.text, hit.found)}</button>`,
    )
    .join('');
}

function documentSetHtml({ documents, main }: DocumentsSource): string {
  if (documents.length === 1) {
    return documentCardHtml(main);
  }
  const { stem } = titleParts(main.title);
  const note = [ownerAndYear(main), documentCountText(documents.length)].join(', ');
  const pages = documents.map((familyDocument) => {
    const { id, title } = familyDocument;
    const label = isReservedDocument(familyDocument) ? reservedTitleText(title) : title;
    const picture = thumbnailHtml(familyDocument, PAGE_HEIGHT_IN_PIXELS);
    return `<button class="document-page" type="button" data-document="${id}" aria-label="${escapedHtml(label)}">${picture}<small>${escapedHtml(titleParts(title).part ?? title)}</small></button>`;
  });
  return `<h4 class="source-name">${escapedHtml(stem)}${clueBadgeHtml(main)}</h4><small class="source-note">${escapedHtml(note)}</small><div class="document-pages">${pages.join('')}</div>`;
}

function linkHtml({ address, site, title }: SourceLink): string {
  return `<a class="paper-link" href="${escapedHtml(address)}" rel="noopener" target="_blank">${escapedHtml(title)}<span class="paper-site">${escapedHtml(site)}</span></a>`;
}

function referenceHtml(group: string, { detail, text }: SourceItem): string {
  const note = detail == null ? '' : `<div class="row-description">${escapedHtml(detail)}</div>`;
  return `<div class="row"><div class="lead">${escapedHtml(group)}</div><div>${escapedHtml(text)}${note}</div></div>`;
}

function sourceHtml(source: Source): string {
  switch (source.kind) {
    case SourceKind.DOCUMENTS: {
      const links = source.links.map((link) => linkHtml(link));
      const linksHtml =
        links.length === 0 ? '' : `<div class="source-links">${links.join('')}</div>`;
      return `${documentSetHtml(source)}${linksHtml}`;
    }
    case SourceKind.LINK:
      return linkHtml(source.link);
    case SourceKind.REFERENCE:
      return referenceHtml(source.group, source.item);
  }
}
