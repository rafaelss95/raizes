import type { FamilyDocument, SourceItem, SourceLink } from '#source/client/family/family-types';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import { family, findPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { normalizedText } from '#source/client/family/names';
import { ownerAndYear } from '#source/client/scenes/documents/document-cards';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { kindTitle, linkStem, archiveTexts, titleParts } from '#source/client/texts/archive-texts';

const collator = new Intl.Collator('pt-BR', { numeric: true });
const SITE_PREFIX_PATTERN = /^https?:\/\/(?:www\.)?/u;
const SPACES_PATTERN = /\s+/u;

export enum SourceKind {
  DOCUMENTS = 'documents',
  LINK = 'link',
  REFERENCE = 'reference',
}

export function isSourceMatch(source: Source, { hasPictureOnly, query }: SourceFilter): boolean {
  if (hasPictureOnly && source.kind !== SourceKind.DOCUMENTS) {
    return false;
  }
  const text = normalizedText(searchedText(source));
  return normalizedText(query)
    .split(SPACES_PATTERN)
    .every((word) => text.includes(word));
}

export function sourceHits(source: Source, searched: SearchedWords): ReadonlyArray<SourceHit> {
  switch (source.kind) {
    case SourceKind.DOCUMENTS:
      return source.documents.flatMap((familyDocument) => {
        const hit = documentHit(familyDocument, searched);
        return hit == null || hit.part === FoundPart.TITLE ? [] : [{ hit, id: familyDocument.id }];
      });
    case SourceKind.LINK:
    case SourceKind.REFERENCE:
      return [];
  }
}

export function sourceSections(): ReadonlyArray<SourceSection> {
  const { sourceGroups, sourceLinks } = family();
  const documentSources = documentSourcesOf(sourceLinks);
  const shownLinks = new Set(documentSources.flatMap(({ links }) => links));
  const references = sourceGroups.flatMap(({ items, title }) =>
    items.map((item) => ({ group: title, item, kind: SourceKind.REFERENCE }) as const),
  );
  const links = sourceLinks.flatMap((link) =>
    shownLinks.has(link) ? [] : [{ kind: SourceKind.LINK, link } as const],
  );
  const sections: ReadonlyArray<SourceSection> = [
    kindSections(documentSources),
    { sources: references, title: archiveTexts.withoutPicture },
    { sources: links, title: archiveTexts.links },
  ].flat();
  return sections.filter(({ sources }) => sources.length > 0);
}

function comparableAddress(address: string): string {
  return address.replace(SITE_PREFIX_PATTERN, '');
}

function documentSets(): ReadonlyArray<DocumentSet> {
  const ordered = shownDocuments().toSorted((one, other) => collator.compare(one.year, other.year));
  const groups = [...groupedBy(ordered, (each) => setKey(each)).values()];
  return groups.flatMap((documents) => {
    const [main] = documents;
    return main == null ? [] : [{ documents, main }];
  });
}

function documentSourcesOf(links: ReadonlyArray<SourceLink>): ReadonlyArray<DocumentsSource> {
  const sets = documentSets();
  const ownerByStem = new Map(
    [...groupedBy(links, ({ title }) => linkStem(title))].map(([stem, siblings]) => [
      stem,
      onlyOne(siblings.flatMap((link) => ownerByAddress(link, sets) ?? [])),
    ]),
  );
  const ownerOf = (link: SourceLink): DocumentSet | null =>
    ownerByAddress(link, sets) ?? ownerByStem.get(linkStem(link.title)) ?? null;
  return sets.map(({ documents, main }) => ({
    documents,
    kind: SourceKind.DOCUMENTS,
    links: links.filter((link) => ownerOf(link)?.main === main),
    main,
  }));
}

function documentText(familyDocument: FamilyDocument): string {
  const { kind, location, ownerIds, people, title } = familyDocument;
  const names = [people, ownerIds].flat().flatMap((id) => {
    const person = findPerson(id);
    return person == null ? [] : [person.name, person.searchNames ?? []].flat();
  });
  return [title, kind, location, ownerAndYear(familyDocument), names].flat().join('\n');
}

function kindSections(sources: ReadonlyArray<DocumentsSource>): ReadonlyArray<SourceSection> {
  const byKind = groupedBy(sources, ({ main }) => main.kind);
  return [...byKind]
    .map(([kind, ofKind]) => ({ sources: ofKind, title: kindTitle(kind) }))
    .toSorted((one, other) => collator.compare(one.title, other.title));
}

function linkText({ site, title }: SourceLink): string {
  return `${title}\n${site}`;
}

function onlyOne<T>(items: ReadonlyArray<T>): T | null {
  const [first = null, ...others] = new Set(items);
  return others.length === 0 ? first : null;
}

function ownerByAddress(link: SourceLink, sets: ReadonlyArray<DocumentSet>): DocumentSet | null {
  const wanted = comparableAddress(link.address);
  return onlyOne(
    sets.filter(({ documents }) =>
      documents.some(({ address }) => comparableAddress(address) === wanted),
    ),
  );
}

function searchedText(source: Source): string {
  switch (source.kind) {
    case SourceKind.DOCUMENTS: {
      const documents = source.documents.map((each) => documentText(each));
      const links = source.links.map((link) => linkText(link));
      return [documents, links].flat().join('\n');
    }
    case SourceKind.LINK:
      return linkText(source.link);
    case SourceKind.REFERENCE:
      return [source.group, source.item.text, source.item.detail ?? ''].join('\n');
  }
}

function setKey({ id, isClue = false, kind, ownerIds, title, year }: FamilyDocument): string {
  const { part, stem } = titleParts(title);
  return JSON.stringify(part == null ? [id] : [kind, stem, ownerIds.at(0), year, isClue]);
}

type DocumentSet = { documents: ReadonlyArray<FamilyDocument>; main: FamilyDocument };

export type DocumentsSource = DocumentSet & LinkedDocuments;

type LinkSource = { kind: SourceKind.LINK; link: SourceLink };

type LinkedDocuments = { kind: SourceKind.DOCUMENTS; links: ReadonlyArray<SourceLink> };

type ReferenceSource = { group: string; item: SourceItem; kind: SourceKind.REFERENCE };

export type Source = DocumentsSource | LinkSource | ReferenceSource;

type SourceFilter = { hasPictureOnly: boolean; query: string };

export type SourceHit = { hit: DocumentHit; id: string };

export type SourceSection = { sources: ReadonlyArray<Source>; title: string };
