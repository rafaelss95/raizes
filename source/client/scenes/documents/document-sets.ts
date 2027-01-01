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
  const set =
    documentSets(shownDocuments()).find((each) => each.some((other) => other.id === id)) ?? [];
  const index = set.findIndex((other) => other.id === id);
  return {
    countAfter: sheetCount(set.slice(index + 1)),
    countBefore: sheetCount(set.slice(0, index)),
    nextId: set[index + 1]?.id ?? null,
    previousId: index > 0 ? (set[index - 1]?.id ?? null) : null,
  };
}

export function sheetCount(set: DocumentSet): number {
  let count = 0;
  for (const { sheets } of set) {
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
