import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { branchesOf, branchName } from '#source/client/family/branches';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { family, findPerson, isKnownPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { firstName, normalizedText } from '#source/client/family/names';
import { proofDocumentIds } from '#source/client/family/proof-documents';
import { readableDocuments } from '#source/client/family/readable-documents';
import { ancestorDepths } from '#source/client/family/relatives';
import { bookPeople } from '#source/client/scenes/book/book-content';
import { bookYears } from '#source/client/scenes/book/book-people';
import { BookPart } from '#source/client/scenes/book/book-types';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { kindTitle } from '#source/client/texts/archive-texts';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { least } from '#source/domain/extremes';

export enum ItemGrouping {
  BRANCH = 'branch',
  GENERATION = 'generation',
  KIND = 'kind',
}

export enum ItemShortcut {
  ALL = 'all',
  DIRECT = 'direct',
  NEAR = 'near',
  PROOF = 'proof',
}

const collator = new Intl.Collator('pt-BR', { numeric: true });
export const NEAR_GENERATION = 4;
const OTHERS = Number.MAX_SAFE_INTEGER;
const SPACES_PATTERN = /\s+/u;
export const groupingsOf = {
  [BookPart.DOCUMENTS]: [ItemGrouping.GENERATION, ItemGrouping.BRANCH, ItemGrouping.KIND],
  [BookPart.PEOPLE]: [ItemGrouping.GENERATION, ItemGrouping.BRANCH],
} satisfies Record<PickedPart, ReadonlyArray<ItemGrouping>>;
export const shortcutsOf = {
  [BookPart.DOCUMENTS]: [ItemShortcut.ALL, ItemShortcut.NEAR, ItemShortcut.PROOF],
  [BookPart.PEOPLE]: [ItemShortcut.ALL, ItemShortcut.NEAR, ItemShortcut.DIRECT],
} satisfies Record<PickedPart, ReadonlyArray<ItemShortcut>>;
const documentItems = rememberedByPerson((rootId) =>
  readableDocuments().map((familyDocument) => documentItem(familyDocument, rootId)),
);
const personItems = rememberedByPerson((rootId) =>
  bookPeople().map((person) => personItem(person, rootId)),
);
const itemsOfPart = {
  [BookPart.DOCUMENTS]: documentItems,
  [BookPart.PEOPLE]: personItems,
} satisfies Record<PickedPart, (rootId: string) => ReadonlyArray<BookItem>>;

export function bookItems(part: PickedPart, rootId: string): ReadonlyArray<BookItem> {
  return itemsOfPart[part](rootId);
}

export function groupedItems(
  items: ReadonlyArray<BookItem>,
  grouping: ItemGrouping,
  rootId: string,
): ReadonlyArray<ItemGroup> {
  const groups = [...groupedBy(items, (item) => groupKey(item, grouping))];
  return groups
    .map(([key, own]) => ({
      items: own.toSorted(
        (one, other) =>
          collator.compare(one.kind, other.kind) || collator.compare(one.order, other.order),
      ),
      key,
      place: groupPlace(key, grouping, own.length),
      title: groupTitle(key, grouping, rootId),
    }))
    .toSorted((one, other) => one.place - other.place || collator.compare(one.title, other.title));
}

export function isItemMatch({ searched }: BookItem, query: string): boolean {
  return normalizedText(query)
    .split(SPACES_PATTERN)
    .every((word) => searched.includes(word));
}

export function shortcutIds(
  part: PickedPart,
  shortcut: ItemShortcut,
  rootId: string,
): ReadonlySet<string> {
  const items = bookItems(part, rootId);
  const isIncluded = ({ generation, id }: BookItem): boolean => {
    switch (shortcut) {
      case ItemShortcut.ALL:
        return true;
      case ItemShortcut.DIRECT:
        return generation !== OTHERS;
      case ItemShortcut.NEAR:
        return generation <= NEAR_GENERATION;
      case ItemShortcut.PROOF:
        return proofDocumentIds().has(id);
    }
  };
  return new Set(items.flatMap((item) => (isIncluded(item) ? [item.id] : [])));
}

function branchKey(personIds: ReadonlyArray<string>): string {
  const branches = [...new Set(personIds.slice(0, 1).flatMap((id) => branchesOf(id) ?? []))];
  const [branch = bookPickerTexts.others, ...more] = branches;
  return more.length === 0 ? branch : bookPickerTexts.severalBranches;
}

function documentItem(familyDocument: FamilyDocument, rootId: string): BookItem {
  const { id, kind, location, ownerIds, people, title, year } = familyDocument;
  const owners = ownerIds.length === 0 ? people : ownerIds;
  const names = [ownerIds, people].flat().flatMap((personId) => {
    const person = findPerson(personId);
    return person == null ? [] : [person.name, person.searchNames ?? []].flat();
  });
  return {
    branch: branchKey(owners.filter((owner) => isKnownPerson(owner))),
    document: familyDocument,
    generation: generationOf(owners, rootId),
    id,
    kind,
    note: ownerAndYear(familyDocument),
    order: `${year} ${title}`,
    searched: normalizedText([title, kind, location, year, names].flat().join('\n')),
    title,
  };
}

function generationOf(personIds: ReadonlyArray<string>, rootId: string): number {
  const depths = ancestorDepths(rootId);
  return Math.min(OTHERS, least(personIds.map((id) => depths.get(id) ?? OTHERS)));
}

function groupKey({ branch, generation, kind }: BookItem, grouping: ItemGrouping): string {
  switch (grouping) {
    case ItemGrouping.BRANCH:
      return branch;
    case ItemGrouping.GENERATION:
      return String(generation);
    case ItemGrouping.KIND:
      return kind;
  }
}

function groupPlace(key: string, grouping: ItemGrouping, itemCount: number): number {
  switch (grouping) {
    case ItemGrouping.BRANCH: {
      const place = family().branches.findIndex(({ id }) => id === key);
      return place === -1 ? OTHERS : place;
    }
    case ItemGrouping.GENERATION:
      return numberFrom(key);
    case ItemGrouping.KIND:
      return -itemCount;
  }
}

function groupTitle(key: string, grouping: ItemGrouping, rootId: string): string {
  switch (grouping) {
    case ItemGrouping.BRANCH: {
      const name = branchName(key);
      return name.length === 0 ? key : name;
    }
    case ItemGrouping.GENERATION: {
      const generation = numberFrom(key);
      if (generation === OTHERS) {
        return bookPickerTexts.others;
      }
      return generation === 0 ? firstName(rootId) : viewCopy.elderGeneration(generation).link;
    }
    case ItemGrouping.KIND:
      return kindTitle(key);
  }
}

function personItem(person: Person, rootId: string): BookItem {
  const { id, name, searchNames = [] } = person;
  return {
    branch: branchKey([id]),
    document: null,
    generation: generationOf([id], rootId),
    id,
    kind: '',
    note: bookYears(person) ?? '',
    order: name,
    searched: normalizedText([name, searchNames].flat().join('\n')),
    title: name,
  };
}

export type BookItem = {
  branch: string;
  document: FamilyDocument | null;
  generation: number;
  id: string;
  kind: string;
  note: string;
  order: string;
  searched: string;
  title: string;
};

export type ItemGroup = { items: ReadonlyArray<BookItem>; key: string; title: string };
