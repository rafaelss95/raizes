import type { Couple } from '#source/client/family/couples';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { WeakLevel } from '#source/client/family/link-level';
import { childrenOfCouple, couplesOf, parentsOf } from '#source/client/family/couples';
import { isLockedDocument } from '#source/client/family/document-access';
import { originLines } from '#source/client/family/document-origin';
import { isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { linkDoubt } from '#source/client/family/link-doubt';
import { weakestLevel, weakLevelBetween } from '#source/client/family/link-level';
import { personUnions } from '#source/client/family/person-unions';
import { areCompanions, areFormerSpouses, parentIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { factsOf } from '#source/client/panel/fact-lines';
import { weddingFact } from '#source/client/panel/marriage-lines';
import { bookYears } from '#source/client/scenes/book/book-people';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { bookTexts, parentsWithLevel } from '#source/client/texts/book-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { reservedDocumentText } from '#source/client/texts/documents-texts';
import {
  familySheetTexts,
  otherUnionsText,
  unionText,
} from '#source/client/texts/family-reports-texts';
import { endLine, marriageListTexts } from '#source/client/texts/marriage-list-texts';

enum SheetRow {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  BURIAL = 'burial',
  DEATH = 'death',
  OTHER_UNIONS = 'other-unions',
  PARENTS = 'parents',
}

export const sheetRows = [
  { label: familySheetTexts.birth, row: SheetRow.BIRTH },
  { label: bookTexts.baptism, row: SheetRow.BAPTISM },
  { label: bookTexts.death, row: SheetRow.DEATH },
  { label: familySheetTexts.burial, row: SheetRow.BURIAL },
  { label: familySheetTexts.parents, row: SheetRow.PARENTS },
  { label: familySheetTexts.otherUnions, row: SheetRow.OTHER_UNIONS },
] as const;

export function sheetContents(couple: Couple): SheetContents {
  const { ids } = couple;
  return {
    children: childrenOfCouple(couple).map((id) => childLine(id, ids)),
    couple,
    documents: documentLines(ids),
    people: ids.map((id) => personColumn(id, ids)),
    union: unionLine(ids),
  };
}

function childLine(id: string, coupleIds: ReadonlyArray<string>): SheetChild {
  const person = personOf(id);
  const levels = coupleIds.flatMap((parentId) => weakLevelBetween(parentId, id) ?? []);
  const weakLevel = weakestLevel(levels);
  return {
    couple: couplesOf(id).at(0) ?? null,
    id,
    name: person.name,
    unions: personUnions(person).map((union) => unionText(union)),
    weakLevel,
    weakReason: weakLevel == null ? null : (linkDoubt(person)?.reason ?? null),
    years: bookYears(person),
  };
}

function documentLines(ids: ReadonlyArray<string>): ReadonlyArray<SheetDocument> {
  return shownDocuments()
    .filter(
      ({ isClue, ownerIds, people }) =>
        isClue !== true &&
        (ownerIds.some((id) => ids.includes(id)) ||
          (ids.length > 1 && ids.every((id) => people.includes(id)))),
    )
    .toSorted((one, other) => one.year.localeCompare(other.year))
    .map((document) => documentLine(document));
}

function documentLine(document: FamilyDocument): SheetDocument {
  const { id, title, year } = document;
  const isLocked = isLockedDocument(document);
  return isLocked
    ? { id, isLocked, sourceLines: [], title: reservedDocumentText(year) }
    : { id, isLocked, sourceLines: originLines(document), title };
}

function isClosedToGuest(ids: ReadonlyArray<string>): boolean {
  return isGuest() && ids.some((id) => personOf(id).isDeceased !== true);
}

function parentsText(id: string): string {
  return parentIds(id)
    .map((parentId) => {
      const { name } = personOf(parentId);
      const level = weakLevelBetween(parentId, id);
      return level == null ? name : parentsWithLevel(name, confidenceTexts.levels[level]);
    })
    .join('; ');
}

function personColumn(id: string, coupleIds: ReadonlyArray<string>): SheetPerson {
  const person = personOf(id);
  const { name } = person;
  const texts = new Map(factsOf(person).map(({ fact, text }) => [fact, text]));
  const others = personUnions(person).filter(
    ({ partnerId }) => partnerId == null || !coupleIds.includes(partnerId),
  );
  return {
    facts: {
      [SheetRow.BAPTISM]: texts.get(LifeFact.BAPTISM) ?? '',
      [SheetRow.BIRTH]: texts.get(LifeFact.BIRTH) ?? '',
      [SheetRow.BURIAL]: texts.get(LifeFact.BURIAL) ?? '',
      [SheetRow.DEATH]: texts.get(LifeFact.DEATH) ?? '',
      [SheetRow.OTHER_UNIONS]: otherUnionsText(others),
      [SheetRow.PARENTS]: parentsText(id),
    },
    id,
    name,
    parents: parentsOf(id),
  };
}

function unionLine([first = '', second]: ReadonlyArray<string>): SheetUnion | null {
  if (second == null || isClosedToGuest([first, second])) {
    return null;
  }
  const isCompanion = areCompanions(first, second);
  const told = toldMarriageOf(first, second);
  const label = isCompanion ? marriageListTexts.union : familySheetTexts.unionWith;
  const written =
    told == null
      ? marriageListTexts.unknownDate
      : weddingFact({
          label,
          places: (told.person.places ?? []).filter(({ fact }) => fact === told.fact),
          proof: told.proof,
          text: told.text,
        }).text;
  const end = areFormerSpouses(first, second) ? endLine(marriageListTexts.endedBySeparation) : '';
  return { label, text: [`${written}.`, end].filter((part) => part.length > 0).join(' ') };
}

export type SheetChild = {
  couple: Couple | null;
  id: string;
  name: string;
  unions: ReadonlyArray<string>;
  weakLevel: WeakLevel | null;
  weakReason: string | null;
  years: string | null;
};

export type SheetContents = {
  children: ReadonlyArray<SheetChild>;
  couple: Couple;
  documents: ReadonlyArray<SheetDocument>;
  people: ReadonlyArray<SheetPerson>;
  union: SheetUnion | null;
};

export type SheetDocument = {
  id: string;
  isLocked: boolean;
  sourceLines: ReadonlyArray<string>;
  title: string;
};

export type SheetPerson = {
  facts: Readonly<Record<SheetRow, string>>;
  id: string;
  name: string;
  parents: Couple | null;
};

type SheetUnion = { label: string; text: string };
