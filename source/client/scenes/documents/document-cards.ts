import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { family, personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { firstName, normalizedText } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import {
  documentTexts,
  isNamedKinship,
  originalBookText,
  ownerText,
  parentsText,
  pluralKinshipText,
  possessivePlurals,
  possessiveWords,
} from '#source/client/texts/documents-texts';

export function documentListHtml(): string {
  const { documents } = family();
  const cards = documents.map((familyDocument) =>
    cardHtml(familyDocument, { height: 60, note: ownerAndYear(familyDocument) }),
  );
  return `<p>${documentTexts.introduction}</p>${cards.join('')}`;
}

export function documentOwnerKinship({ partnerId, personId }: FamilyDocument): string | null {
  const { rootId } = viewState;
  const kinship = personId === rootId ? '' : kinshipLabel(rootId, personId);
  if (!isNamedKinship(kinship)) {
    return null;
  }
  const ownerName = isViewer(rootId) ? null : firstName(rootId);
  const { father, mother } = personOf(rootId);
  if (partnerId != null && father === personId && mother === partnerId) {
    return parentsText(ownerName);
  }
  const partnerKinship =
    partnerId == null || partnerId === rootId ? '' : kinshipLabel(rootId, partnerId);
  if (genderlessText(partnerKinship) === genderlessText(kinship)) {
    return ownerText({
      kinship: pluralKinshipText(partnerKinship),
      ownerName,
      possessive: pluralPossessive(personId, partnerId),
    });
  }
  return ownerText({ kinship, ownerName, possessive: byGender(personId, possessiveWords) });
}

export function linksWithoutDocument(person: Person): ReadonlyArray<PersonLink> {
  return documentsOf(person.id).length === 0
    ? person.links
    : person.links.filter((link) => link.isInDocuments !== true);
}

export function ownerAndYear(familyDocument: FamilyDocument): string {
  return [documentOwnerKinship(familyDocument), familyDocument.year]
    .filter((text) => text != null)
    .join(', ');
}

export function personDocumentsHtml(id: string): string {
  const cards = documentsOf(id).map((familyDocument) =>
    cardHtml(familyDocument, { height: 48, note: originalBookText(familyDocument.year) }),
  );
  return cards.length === 0 ? '' : `<div class="panel-documents">${cards.join('')}</div>`;
}

function cardHtml(familyDocument: FamilyDocument, { height, note }: CardLook): string {
  const { id, isClue, thumbnail, title } = familyDocument;
  const badge =
    isClue === true
      ? ` <span class="badge-slot"><span class="badge warning">${documentTexts.clue}</span></span>`
      : '';
  const picture = `<span class="document-thumbnail" data-picture="${PictureState.LOADING}"><svg aria-hidden="true" class="thumbnail-leaf" viewBox="0 -6 16 12"><use class="picture-shape" href="#leaf-shape"/></svg><svg aria-hidden="true" class="missing-picture" viewBox="0 0 24 24"><use class="picture-shape" href="#missing-picture-shape"/></svg><img src="${thumbnail}" alt="" width="96" height="${String(height)}" loading="lazy"></span>`;
  const text = `<span><b>${escapedHtml(title)}${badge}</b><small>${escapedHtml(note)}</small></span>`;
  return `<button class="document-card" type="button" data-document="${id}">${picture}${text}</button>`;
}

function documentsOf(id: string): ReadonlyArray<FamilyDocument> {
  const { documents } = family();
  return documents.filter(({ people }) => people.includes(id));
}

function genderlessText(kinship: string): string {
  return normalizedText(kinship).replace('ª', 'º');
}

function pluralPossessive(personId: string, partnerId = ''): string {
  const areWomen = isFemale(personId) && isFemale(partnerId);
  return areWomen ? possessivePlurals.feminine : possessivePlurals.masculine;
}

type CardLook = { height: number; note: string };
