import type { FamilyDocument, IndexRecord } from '#source/client/family/family-types';
import type { DocumentSet } from '#source/client/scenes/documents/document-sets';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import { family, findPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { normalizedText, searchedNames } from '#source/client/family/names';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { documentSets } from '#source/client/scenes/documents/document-sets';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { groupTexts, paperGroupOf } from '#source/client/texts/archive-texts';

const collator = new Intl.Collator('pt-BR', { numeric: true });
const SPACES_PATTERN = /\s+/u;

export function archiveItems(): ReadonlyArray<ArchiveItem> {
  const pictured = documentSets(shownDocuments()).flatMap((documents) => {
    const [main] = documents;
    return main == null ? [] : [{ documents, main }];
  });
  const indexed = family().indexRecords.map((main) => ({ documents: [], main }));
  return [pictured, indexed]
    .flat()
    .toSorted((one, other) => collator.compare(one.main.year, other.main.year));
}

export function archiveSections(items: ReadonlyArray<ArchiveItem>): ReadonlyArray<ArchiveSection> {
  return [...groupedBy(items, ({ main }) => paperGroupOf(main.kind))]
    .map(([group, ofGroup]) => ({ items: ofGroup, title: groupTexts[group] }))
    .toSorted((one, other) => collator.compare(one.title, other.title));
}

export function isItemMatch(item: ArchiveItem, query: string): boolean {
  const text = normalizedText(searchedText(item));
  return normalizedText(query)
    .split(SPACES_PATTERN)
    .every((word) => text.includes(word));
}

export function itemHits({ documents }: ArchiveItem, searched: SearchedWords): ItemHits {
  return documents.flatMap((familyDocument) => {
    const hit = documentHit(familyDocument, searched);
    return hit == null || hit.part === FoundPart.TITLE ? [] : [{ hit, id: familyDocument.id }];
  });
}

export function itemPeople({ documents, main }: ArchiveItem): ReadonlyArray<string> {
  const cited = [main, documents].flat().map(({ ownerIds, people }) => [ownerIds, people].flat());
  return [...new Set(cited.flat())];
}

function paperText(paper: FamilyDocument | IndexRecord): string {
  const { kind, location, ownerIds, people, title } = paper;
  const names = [people, ownerIds].flat().flatMap((id) => {
    const person = findPerson(id);
    return person == null ? [] : searchedNames(person);
  });
  return [title, kind, location, ownerAndYear(paper), names].flat().join('\n');
}

function searchedText({ documents, main }: ArchiveItem): string {
  return [main, documents]
    .flat()
    .map((paper) => paperText(paper))
    .join('\n');
}

export type ArchiveItem = { documents: DocumentSet; main: FamilyDocument | IndexRecord };

export type ArchiveSection = { items: ReadonlyArray<ArchiveItem>; title: string };

type ItemHit = { hit: DocumentHit; id: string };

export type ItemHits = ReadonlyArray<ItemHit>;
