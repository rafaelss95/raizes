import type { FamilyDocument } from '#source/client/family/family-types';
import type { Kinship } from '#source/client/texts/kinship-words';
import { viewState } from '#source/client/app/view-state';
import { DocumentRole } from '#source/client/family/document-record';
import { findPerson, isKnownPerson, personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { rootNameUnlessViewer } from '#source/client/family/kinship-to-root';
import { normalizedText, searchedNames } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import {
  ownerInSentence,
  OwnerRelation,
  parentsInSentence,
  possessivePlurals,
  possessiveWords,
  relativeText,
  severalKinship,
} from '#source/client/texts/documents-texts';
import { capitalized, listedText } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { coupleKinship } from '#source/client/texts/kinship-words';

const LARGEST_COUPLE = 2;
const WORD_PATTERN = /[^\p{Letter}]+/u;
const mainRoles = new Set<DocumentRole>([
  DocumentRole.BAPTIZED,
  DocumentRole.DECEASED,
  DocumentRole.NEWBORN,
]);
const parentRelations = new Map<DocumentRole, OwnerRelation>([
  [DocumentRole.FATHER, OwnerRelation.FATHER],
  [DocumentRole.MOTHER, OwnerRelation.MOTHER],
]);

export function documentOwnerKinship(about: DocumentOwners): string | null {
  const kinship = kinshipInSentenceOf(about);
  return kinship == null ? null : capitalized(kinship);
}

export function ownerAndYear(about: DocumentAbout): string {
  const owner = isAboutOwner(about) ? documentOwnerKinship(about) : relativeLine(about);
  return [owner, about.year].filter((text) => text != null).join(', ');
}

function isAboutOwner({ ownerIds, record, title }: DocumentAbout): boolean {
  const main = record?.people.find(({ role }) => mainRoles.has(role));
  if (main?.match != null) {
    return ownerIds.includes(main.match.personId);
  }
  const titleWords = new Set(wordsOf(title));
  return ownerIds.some((id) => {
    const person = findPerson(id);
    const names = person == null ? [] : searchedNames(person);
    return names.some((name) => titleWords.has(wordsOf(name).at(0) ?? ''));
  });
}

function kinshipInSentenceOf({ ownerIds }: DocumentOwners): string | null {
  const { rootId } = viewState;
  const [personId, partnerId] = ownerIds;
  const kinship = ownerKinship(personId);
  if (personId == null || kinship == null || !kinshipCopy.isNamed(kinship)) {
    return null;
  }
  const ownerName = rootNameUnlessViewer();
  const { father, mother } = personOf(rootId);
  if (partnerId != null && father === personId && mother === partnerId) {
    return parentsInSentence(ownerName);
  }
  const several = kinshipOfBoth(kinship, ownerKinship(partnerId));
  return several == null
    ? ownerInSentence({ kinship, ownerName, possessive: byGender(personId, possessiveWords) })
    : ownerInSentence({
        kinship: several,
        ownerName,
        possessive: pluralPossessive(personId, partnerId),
      });
}

function kinshipOfBoth(first: Kinship, second: Kinship | null): Kinship | null {
  if (second == null) {
    return null;
  }
  return first.word === second.word ? severalKinship(first) : coupleKinship(first, second);
}

function ownerKinship(id: string | undefined): Kinship | null {
  const { rootId } = viewState;
  return id === rootId || !isKnownPerson(id) ? null : kinshipOf(rootId, id);
}

function pluralPossessive(personId: string, partnerId = ''): string {
  const areWomen = isFemale(personId) && isFemale(partnerId);
  return areWomen ? possessivePlurals.feminine : possessivePlurals.masculine;
}

function relationOf({ ownerIds, record }: DocumentAbout): OwnerRelation {
  const cited = record?.people ?? [];
  const hasMain = cited.some(({ role }) => mainRoles.has(role));
  const owner = cited.find(({ match }) => match?.personId === ownerIds.at(0));
  const relation = owner == null ? null : parentRelations.get(owner.role);
  return hasMain && ownerIds.length === 1 && relation != null ? relation : OwnerRelation.CITED;
}

function relativeLine(about: DocumentAbout): string | null {
  const names = about.ownerIds.flatMap((id) => findPerson(id)?.name ?? []);
  const kinship = names.length > LARGEST_COUPLE ? null : kinshipInSentenceOf(about);
  return names.length === 0 ? null : relativeText(relationOf(about), listedText(names), kinship);
}

function wordsOf(text: string): ReadonlyArray<string> {
  return normalizedText(text).split(WORD_PATTERN);
}

export type DocumentAbout = DocumentOwners & WrittenAbout;

type DocumentOwners = { ownerIds: ReadonlyArray<string> };

type WrittenAbout = { record?: FamilyDocument['record']; title: string; year: string };
