import type { FamilyDocument } from '#source/client/family/family-types';
import { documentsAgainst } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { findPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { normalizedText } from '#source/client/family/names';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { compareTexts } from '#source/client/texts/compare-texts';

const SPACE_PATTERN = /\s+/u;

export function matchingIds(
  documents: ReadonlyArray<FamilyDocument>,
  searchText: string,
): ReadonlySet<string> {
  const query = normalizedText(searchText.trim());
  return new Set(documents.flatMap((each) => (isMatch(each, query) ? [each.id] : [])));
}

export function pickerGroups(otherId: string | null): ReadonlyArray<PickerGroup> {
  const documents = shownDocuments().filter(({ id }) => id !== otherId);
  const other = shownDocuments().find(({ id }) => id === otherId);
  const against = otherId == null ? new Set<string>() : documentsAgainst(otherId);
  const people = new Set(other == null ? [] : citedIds(other));
  const isRelated = (each: FamilyDocument): boolean =>
    citedIds(each).some((id): boolean => people.has(id));
  const groupOf = (each: FamilyDocument): string => {
    if (against.has(each.id)) {
      return compareTexts.disagreeing;
    }
    return isRelated(each) ? compareTexts.samePeople : compareTexts.otherDocuments;
  };
  const groups = groupedBy(documents, groupOf);
  return [compareTexts.disagreeing, compareTexts.samePeople, compareTexts.otherDocuments].flatMap(
    (title) => {
      const own = groups.get(title);
      return own == null ? [] : [{ documents: own, title }];
    },
  );
}

export function refusalOf(
  documents: ReadonlyArray<FamilyDocument>,
  id: string,
  otherId: string | null,
): string | null {
  if (id === otherId) {
    return compareTexts.sameSheet;
  }
  const isLocked = documents.some((each) => each.id === id && isLockedDocument(each));
  return isLocked ? compareTexts.reserved : null;
}

function citedIds({ ownerIds, people }: FamilyDocument): ReadonlyArray<string> {
  return [ownerIds, people].flat();
}

function isMatch(familyDocument: FamilyDocument, query: string): boolean {
  const { kind, title, year } = familyDocument;
  const names = citedIds(familyDocument).map((id) => findPerson(id)?.name ?? '');
  const text = normalizedText([title, kind, year, names].flat().join(' '));
  return query.split(SPACE_PATTERN).every((word) => text.includes(word));
}

export type PickerGroup = { documents: ReadonlyArray<FamilyDocument>; title: string };
