import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import type { Kinship } from '#source/client/texts/kinship-words';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { isLockedDocument } from '#source/client/family/document-access';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { lockedThumbnailHtml, reservedBadgeHtml } from '#source/client/scenes/documents/lock-look';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import {
  documentTexts,
  originalBookText,
  ownerText,
  parentsText,
  possessivePlurals,
  possessiveWords,
  reservedDocumentText,
  severalKinship,
} from '#source/client/texts/documents-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { coupleKinship } from '#source/client/texts/kinship-words';

export function documentCardHtml(familyDocument: FamilyDocument): string {
  return cardHtml(familyDocument, { height: 60, note: ownerAndYear(familyDocument) });
}

export function documentOwnerKinship({ ownerIds }: FamilyDocument): string | null {
  const { rootId } = viewState;
  const [personId, partnerId] = ownerIds;
  const kinship = ownerKinship(personId);
  if (personId == null || kinship == null || !kinshipCopy.isNamed(kinship)) {
    return null;
  }
  const ownerName = isViewer(rootId) ? null : firstName(rootId);
  const { father, mother } = personOf(rootId);
  if (partnerId != null && father === personId && mother === partnerId) {
    return parentsText(ownerName);
  }
  const several = kinshipOfBoth(kinship, ownerKinship(partnerId));
  return several == null
    ? ownerText({ kinship, ownerName, possessive: byGender(personId, possessiveWords) })
    : ownerText({ kinship: several, ownerName, possessive: pluralPossessive(personId, partnerId) });
}

export function linksWithoutDocument(person: Person): ReadonlyArray<PersonLink> {
  return documentsOf(person.id).length === 0
    ? person.links
    : person.links.filter((link) => link.isInDocuments !== true);
}

export function clueBadgeHtml({ isClue }: FamilyDocument): string {
  return isClue === true
    ? ` <span class="badge-slot"><span class="badge warning">${documentTexts.clue}</span></span>`
    : '';
}

export function ownerAndYear(familyDocument: FamilyDocument): string {
  return [documentOwnerKinship(familyDocument), familyDocument.year]
    .filter((text) => text != null)
    .join(', ');
}

export function thumbnailHtml(familyDocument: FamilyDocument, height: number): string {
  if (isLockedDocument(familyDocument)) {
    return lockedThumbnailHtml();
  }
  return `<span class="document-thumbnail" data-picture="${PictureState.LOADING}"><svg aria-hidden="true" class="thumbnail-leaf" viewBox="0 -6 16 12"><use class="picture-shape" href="#leaf-shape"/></svg><svg aria-hidden="true" class="missing-picture" viewBox="0 0 24 24"><use class="picture-shape" href="#missing-picture-shape"/></svg><img src="${familyDocument.thumbnail}" alt="" width="96" height="${String(height)}" loading="lazy"></span>`;
}

export function personDocumentsHtml(id: string): string {
  const cards = documentsOf(id).map((familyDocument) =>
    cardHtml(familyDocument, { height: 48, note: originalBookText(familyDocument.year) }),
  );
  return cards.length === 0 ? '' : `<div class="panel-documents">${cards.join('')}</div>`;
}

function cardHtml(familyDocument: FamilyDocument, { height, note }: CardLook): string {
  const { id, title, year } = familyDocument;
  const picture = thumbnailHtml(familyDocument, height);
  const text = `<span><b>${escapedHtml(title)}${clueBadgeHtml(familyDocument)}${reservedBadgeHtml(familyDocument)}</b><small>${escapedHtml(isLockedDocument(familyDocument) ? reservedDocumentText(year) : note)}</small></span>`;
  return `<button class="document-card" type="button" data-document="${id}">${picture}${text}</button>`;
}

function documentsOf(id: string): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter(({ people }) => people.includes(id));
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

type CardLook = { height: number; note: string };
