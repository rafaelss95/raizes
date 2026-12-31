import type { CitedPerson, DocumentFact } from '#source/client/family/document-record';
import type { StoredDocument } from '#source/family-file/stored-family';
import { DocumentRole } from '#source/client/family/document-record';
import { sampleRecord } from '#tests/support/sample-document';

export function citedPerson(id: string, changes: Partial<CitedPerson> = {}): CitedPerson {
  return { id, name: id, places: [], role: DocumentRole.MENTIONED, ...changes };
}

export function recordedDocument(
  people: ReadonlyArray<CitedPerson>,
  { facts = [], ...changes }: RecordedChanges = {},
): StoredDocument {
  return { ...sampleRecord(changes), record: { facts, people } };
}

type RecordedChanges = Partial<StoredDocument> & WrittenFacts;

type WrittenFacts = { facts?: ReadonlyArray<DocumentFact> };
