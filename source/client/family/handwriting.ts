import type { FamilyDocument } from '#source/client/family/family-types';
import type { Handwriting } from '#source/client/family/portrait';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { findPerson } from '#source/client/family/family-store';
import { readableDocuments } from '#source/client/family/readable-documents';

const readableById = rememberedByFamily(
  () => new Map(readableDocuments().map((document) => [document.id, document])),
);

export function shownHandwriting(id: string): ShownHandwriting | null {
  const handwriting = findPerson(id)?.handwriting;
  const document = handwriting == null ? null : readableById().get(handwriting.documentId);
  return handwriting == null || document == null ? null : { ...handwriting, document };
}

export type ShownHandwriting = Handwriting & WrittenIn;

type WrittenIn = { document: FamilyDocument };
