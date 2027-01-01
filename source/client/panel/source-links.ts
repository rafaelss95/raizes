import type { FamilyDocument } from '#source/client/family/family-types';
import { isLockedDocument } from '#source/client/family/document-access';
import { documentLabel } from '#source/client/family/document-label';
import { family } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { textWithTellersHtml } from '#source/client/panel/people-in-text';
import { clueBadgeHtml } from '#source/client/scenes/documents/document-cards';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { sourceLinkText } from '#source/client/texts/documents-texts';

export function addressesInSources(sources: ReadonlyArray<string>): ReadonlySet<string> {
  const { documents, sourcePages = [] } = family();
  return new Set(
    [
      documents.flatMap((document) =>
        sources.includes(documentLabel(document)) ? [document.address] : [],
      ),
      sourcePages.flatMap(({ address, text }) => (sources.includes(text) ? [address] : [])),
    ].flat(),
  );
}

function documentLinkHtml(document: FamilyDocument, text: string): string {
  const lock = isLockedDocument(document) ? `${lockIconHtml('lock-drawing')} ` : '';
  return `<button class="source-link" type="button" data-document="${escapedHtml(document.id)}">${lock}${escapedHtml(text)}</button>`;
}

export function factSourceHtml(source: string, text: string | null = null): string {
  const document = shownDocuments().find(({ id }) => id === source);
  if (document != null) {
    return documentLinkHtml(document, text ?? documentLabel(document));
  }
  return URL.canParse(source) ? pageLinkHtml(source, text ?? sourceLinkText(source)) : '';
}

export function sourceHtml(source: string): string {
  const { sourcePages = [] } = family();
  const document = shownDocuments().find(
    (other) =>
      !isLockedDocument(other) && (documentLabel(other) === source || other.title === source),
  );
  if (document != null) {
    return `${documentLinkHtml(document, source)}${clueBadgeHtml(document)}`;
  }
  const page = sourcePages.find(({ text }) => text === source);
  return page == null ? textWithTellersHtml(source) : pageLinkHtml(page.address, source);
}

function pageLinkHtml(address: string, text: string): string {
  return `<a class="source-link" href="${escapedHtml(address)}" target="_blank" rel="noopener">${escapedHtml(text)}</a>`;
}
