import type { FamilyDocument } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { titleParts } from '#source/client/texts/archive-texts';

const collator = new Intl.Collator('pt-BR', { numeric: true });
const places = new WeakMap<FamilyDocument, DocumentSetPlace>();

export function documentSets(documents: ReadonlyArray<FamilyDocument>): ReadonlyArray<DocumentSet> {
  const ordered = documents.toSorted((one, other) => collator.compare(one.year, other.year));
  return [...groupedBy(ordered, (each) => setKey(each)).values()];
}

export function setPlaceOf(familyDocument: FamilyDocument): DocumentSetPlace {
  const place = places.get(familyDocument) ?? readPlace(familyDocument);
  places.set(familyDocument, place);
  return place;
}

function readPlace({ id }: FamilyDocument): DocumentSetPlace {
  const setDocuments =
    documentSets(shownDocuments()).find((documents) =>
      documents.some((other) => other.id === id),
    ) ?? [];
  const index = setDocuments.findIndex((other) => other.id === id);
  return {
    countAfter: sheetCount(setDocuments.slice(index + 1)),
    countBefore: sheetCount(setDocuments.slice(0, index)),
    nextId: setDocuments[index + 1]?.id ?? null,
    previousId: index > 0 ? (setDocuments[index - 1]?.id ?? null) : null,
  };
}

export function sheetCount(setDocuments: DocumentSet): number {
  let count = 0;
  for (const { sheets } of setDocuments) {
    count += sheets.length;
  }
  return count;
}

function setKey({ id, isClue = false, kind, ownerIds, title, year }: FamilyDocument): string {
  const { part, stem } = titleParts(title);
  return JSON.stringify(part == null ? [id] : [kind, stem, ownerIds.at(0), year, isClue]);
}

export type DocumentSet = ReadonlyArray<FamilyDocument>;

export type DocumentSetPlace = {
  countAfter: number;
  countBefore: number;
  nextId: string | null;
  previousId: string | null;
};
