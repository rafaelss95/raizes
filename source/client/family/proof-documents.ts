import type { FamilyDocument } from '#source/client/family/family-types';
import { DocumentRole } from '#source/client/family/document-record';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { readableDocuments } from '#source/client/family/readable-documents';
import { parentIds } from '#source/client/family/relatives';

const parentRoles: ReadonlySet<DocumentRole> = new Set([DocumentRole.FATHER, DocumentRole.MOTHER]);
export const proofDocumentIds = rememberedByFamily((): ReadonlySet<string> => {
  const proofs = proofsByChild();
  const chosen = new Set<string>();
  for (const { id: childId } of family().people) {
    let missing = parentIds(childId);
    for (const { documentId, parents } of (proofs.get(childId) ?? []).toSorted(byWorth)) {
      if (!missing.some((id) => parents.has(id))) {
        continue;
      }
      chosen.add(documentId);
      missing = missing.filter((id) => !parents.has(id));
    }
  }
  return chosen;
});

function byWorth(one: ParentageProof, other: ParentageProof): number {
  return other.parents.size - one.parents.size || one.sheetCount - other.sheetCount;
}

function parentLinks({ isClue, record }: FamilyDocument): ReadonlyArray<ParentLink> {
  const people = isClue === true ? [] : (record?.people ?? []);
  const personIds = new Map(
    people.flatMap(({ id, match }) =>
      match == null || match.isProbable === true ? [] : [[id, match.personId] as const],
    ),
  );
  return people.flatMap(({ id, of = '', role }) => {
    const personId = personIds.get(id);
    const otherId = personIds.get(of);
    if (personId == null || otherId == null) {
      return [];
    }
    if (parentRoles.has(role)) {
      return [{ childId: otherId, parentId: personId }];
    }
    const isChild = role === DocumentRole.CHILD;
    return isChild ? [{ childId: personId, parentId: otherId }] : [];
  });
}

function proofsByChild(): ReadonlyMap<string, ReadonlyArray<ParentageProof>> {
  const proofs = new Map<string, ParentageProof[]>();
  for (const familyDocument of readableDocuments()) {
    const parentsByChild = new Map<string, Set<string>>();
    for (const { childId, parentId } of parentLinks(familyDocument)) {
      if (!parentIds(childId).includes(parentId)) {
        continue;
      }
      const parents = parentsByChild.get(childId) ?? new Set();
      parentsByChild.set(childId, parents.add(parentId));
    }
    for (const [childId, parents] of parentsByChild) {
      const { id: documentId, sheets } = familyDocument;
      const known = proofs.get(childId) ?? [];
      known.push({ documentId, parents, sheetCount: sheets.length });
      proofs.set(childId, known);
    }
  }
  return proofs;
}

type ParentLink = { childId: string; parentId: string };

type ParentageProof = { documentId: string; parents: ReadonlySet<string>; sheetCount: number };
