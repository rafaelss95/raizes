import type { Couple } from '#source/client/family/couples';
import type { FamilyDocument, Person, PersonPlace } from '#source/client/family/family-types';
import type { WeakLevel } from '#source/client/family/link-level';
import { childrenOfCouple, couplesOf, parentsOf } from '#source/client/family/couples';
import { isLockedDocument } from '#source/client/family/document-access';
import { originLines } from '#source/client/family/document-origin';
import { isGuest, personOf } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { linkDoubt } from '#source/client/family/link-doubt';
import { weakestLevel, weakLevelBetween } from '#source/client/family/link-level';
import { personUnions } from '#source/client/family/person-unions';
import { areCompanions, areFormerSpouses, parentIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { bookYears } from '#source/client/scenes/book/book-people';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { bookTexts, parentsWithLevel } from '#source/client/texts/book-texts';
import { cardCopy } from '#source/client/texts/card-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { reservedDocumentText } from '#source/client/texts/documents-texts';
import {
  familySheetTexts,
  otherUnionText,
  unionText,
} from '#source/client/texts/family-reports-texts';
import { endLine, marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { probablePlaceText, shortPlaceText } from '#source/client/texts/place-texts';

const PLACE_END_PATTERN = /[,/(]/u;
const { probable } = marriageListTexts;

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

function dated(text: string, proof: Proof | undefined): string {
  return proof === Proof.PROBABLE && text.length > 0 ? parentsWithLevel(text, probable) : text;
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

function factText({ places = [] }: Person, fact: LifeFact, text: string): string {
  const placeTexts = places.flatMap((place) => (place.fact === fact ? [placeText(place)] : []));
  const untoldPlaces = [...new Set(placeTexts)].filter((place) => !isTold(text, place));
  return [text, untoldPlaces]
    .flat()
    .filter((part) => part.length > 0)
    .join(', ');
}

function isClosedToGuest(ids: ReadonlyArray<string>): boolean {
  return isGuest() && ids.some((id) => personOf(id).isDeceased !== true);
}

function isTold(text: string, place: string): boolean {
  const [name = place] = place.split(PLACE_END_PATTERN);
  return text.includes(name.trim());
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
  const { baptism = '', baptismProof, birth, birthProof, death, deathProof } = person;
  const { details = [], name, shortBirth, shortDeath = '' } = person;
  const birthText = birth ?? shortBirth.replace(cardCopy.birthPrefix, '');
  const burial = details.find(({ fact }) => fact === LifeFact.BURIAL)?.text ?? '';
  const others = personUnions(person).filter(
    ({ partnerId }) => partnerId == null || !coupleIds.includes(partnerId),
  );
  return {
    facts: {
      [SheetRow.BAPTISM]: dated(factText(person, LifeFact.BAPTISM, baptism), baptismProof),
      [SheetRow.BIRTH]: dated(factText(person, LifeFact.BIRTH, birthText), birthProof),
      [SheetRow.BURIAL]: factText(person, LifeFact.BURIAL, burial),
      [SheetRow.DEATH]: dated(factText(person, LifeFact.DEATH, death ?? shortDeath), deathProof),
      [SheetRow.OTHER_UNIONS]: others.map((union) => otherUnionText(union)).join('; '),
      [SheetRow.PARENTS]: parentsText(id),
    },
    id,
    name,
    parents: parentsOf(id),
  };
}

function placeText({ isProbable, place }: PersonPlace): string {
  const text = shortPlaceText(place);
  return isProbable === true ? probablePlaceText(text) : text;
}

function unionLine([first = '', second]: ReadonlyArray<string>): SheetUnion | null {
  if (second == null || isClosedToGuest([first, second])) {
    return null;
  }
  const isCompanion = areCompanions(first, second);
  const told = toldMarriageOf(first, second);
  const place = told == null ? '' : factText(told.person, told.fact, told.text);
  const text = dated(place, told?.proof ?? undefined);
  const end = areFormerSpouses(first, second) ? endLine(marriageListTexts.endedBySeparation) : '';
  const written = text.length === 0 ? marriageListTexts.unknownDate : text;
  return {
    label: isCompanion ? marriageListTexts.union : familySheetTexts.unionWith,
    text: [`${written}.`, end].filter((part) => part.length > 0).join(' '),
  };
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
