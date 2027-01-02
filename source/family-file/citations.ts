import type {
  CitedPerson,
  DocumentFact,
  DocumentRecord,
} from '#source/client/family/document-record';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { DocumentFactKind, DocumentRole } from '#source/client/family/document-record';

const ownRoles: Readonly<Partial<Record<DocumentFactKind, ReadonlyArray<DocumentRole>>>> = {
  [DocumentFactKind.BAPTISM]: [DocumentRole.BAPTIZED, DocumentRole.CHILD],
  [DocumentFactKind.BIRTH]: [DocumentRole.NEWBORN, DocumentRole.CHILD, DocumentRole.BAPTIZED],
  [DocumentFactKind.DEATH]: [DocumentRole.DECEASED],
  [DocumentFactKind.MARRIAGE]: [DocumentRole.GROOM, DocumentRole.BRIDE],
};

export function citationsByPerson(
  documents: ReadonlyArray<StoredDocument>,
): ReadonlyMap<string, ReadonlyArray<Citation>> {
  const citations = new Map<string, Citation[]>();
  for (const document of documents) {
    const { record } = document;
    for (const cited of record?.people ?? []) {
      if (record == null || cited.match == null) {
        continue;
      }
      const known = citations.get(cited.match.personId) ?? [];
      known.push({ cited, document, record });
      citations.set(cited.match.personId, known);
    }
  }
  return citations;
}

export function isAccepted(citation: Citation, { factSources = {} }: StoredPerson): boolean {
  return isCertain(citation) || Object.values(factSources).flat().includes(citation.document.id);
}

export function isCertain({ cited, document }: Citation): boolean {
  return cited.match?.isProbable !== true && document.isClue !== true;
}

export function tellsFact({ cited, record }: Citation, kind: DocumentFactKind): boolean {
  return record.facts.some((fact) => fact.kind === kind && isAbout(fact, cited));
}

function isAbout({ kind, of }: DocumentFact, { id, role }: CitedPerson): boolean {
  return of == null ? (ownRoles[kind] ?? []).includes(role) : of === id;
}

export type Citation = { cited: CitedPerson; document: StoredDocument; record: DocumentRecord };
