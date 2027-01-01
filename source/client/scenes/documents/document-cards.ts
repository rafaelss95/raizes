import type { FamilyDocument, Person, PersonLink } from '#source/client/family/family-types';
import { isLockedDocument } from '#source/client/family/document-access';
import { escapedHtml } from '#source/client/page/dom';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { lockedThumbnailHtml, reservedSealHtml } from '#source/client/scenes/documents/lock-look';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import {
  documentTexts,
  originalBookText,
  reservedDocumentText,
} from '#source/client/texts/documents-texts';

export function documentCardHtml(
  familyDocument: FamilyDocument,
  { badge = null, note = ownerAndYear(familyDocument) }: Partial<CardLook> = {},
): string {
  return cardHtml(familyDocument, { badge, height: 60, note });
}

export function documentsOf(id: string): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter(({ people }) => people.includes(id));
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

export function thumbnailHtml(familyDocument: FamilyDocument, height: number): string {
  if (isLockedDocument(familyDocument)) {
    return lockedThumbnailHtml();
  }
  return `<span class="document-thumbnail" data-picture="${PictureState.LOADING}"><svg aria-hidden="true" class="thumbnail-leaf" viewBox="0 -6 16 12"><use class="picture-shape" href="#leaf-shape"/></svg><svg aria-hidden="true" class="missing-picture" viewBox="0 0 24 24"><use class="picture-shape" href="#missing-picture-shape"/></svg><img class="thumbnail-picture" src="${familyDocument.thumbnail}" alt="" width="96" height="${String(height)}" loading="lazy">${reservedSealHtml(familyDocument)}</span>`;
}

export function personDocumentHtml(familyDocument: FamilyDocument): string {
  return cardHtml(familyDocument, { height: 48, note: originalBookText(familyDocument.year) });
}

function cardHtml(
  familyDocument: FamilyDocument,
  { badge = null, height, note }: CardLook,
): string {
  const { id, title, year } = familyDocument;
  const picture = thumbnailHtml(familyDocument, height);
  const badgeHtml =
    badge == null
      ? ''
      : ` <span class="badge-slot"><span class="badge">${escapedHtml(badge)}</span></span>`;
  const text = `<span><b class="document-name">${escapedHtml(title)}${clueBadgeHtml(familyDocument)}${badgeHtml}</b><small class="document-note">${escapedHtml(isLockedDocument(familyDocument) ? reservedDocumentText(year) : note)}</small></span>`;
  return `<button class="document-card" type="button" data-document="${id}">${picture}${text}</button>`;
}

type CardLook = { badge?: string | null; height: number; note: string };
