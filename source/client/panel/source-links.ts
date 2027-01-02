import type { FamilyDocument } from '#source/client/family/family-types';
import { isLockedDocument } from '#source/client/family/document-access';
import { documentLabel } from '#source/client/family/document-label';
import { family } from '#source/client/family/family-store';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { sourceLinkText } from '#source/client/texts/documents-texts';

export enum SourceKind {
  DOCUMENT = 'document',
  PAGE = 'page',
  TEXT = 'text',
}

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

export function factSourceLink(source: string, text: string | null = null): SourceLink | null {
  const document = shownDocuments().find(({ id }) => id === source);
  if (document != null) {
    return documentLink(document, text ?? documentLabel(document));
  }
  return URL.canParse(source) ? pageLink(source, text ?? sourceLinkText(source)) : null;
}

export function sourceLink(source: string): SourceLink {
  const { sourcePages = [] } = family();
  const document = shownDocuments().find(
    (other) =>
      !isLockedDocument(other) && (documentLabel(other) === source || other.title === source),
  );
  if (document != null) {
    return { ...documentLink(document, source), hasClueBadge: true };
  }
  const page = sourcePages.find(({ text }) => text === source);
  return page == null ? { kind: SourceKind.TEXT, text: source } : pageLink(page.address, source);
}

function documentLink(document: FamilyDocument, text: string): DocumentLink {
  return { document, hasClueBadge: false, kind: SourceKind.DOCUMENT, text };
}

function pageLink(address: string, text: string): PageLink {
  return { address, kind: SourceKind.PAGE, text };
}

type DocumentLink = {
  document: FamilyDocument;
  hasClueBadge: boolean;
  kind: SourceKind.DOCUMENT;
  text: string;
};

type PageLink = { address: string; kind: SourceKind.PAGE; text: string };

export type SourceLink = DocumentLink | PageLink | ToldSource;

type ToldSource = { kind: SourceKind.TEXT; text: string };
