import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { writtenAccess } from '#source/client/family/document-access';
import { textWithNames } from '#source/client/family/person-tokens';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

export function familyOrNull(text: string): Family | null {
  const written = parsedJson(text);
  if (!isFamily(written)) {
    return null;
  }
  const namedText = textWithNames(text, written);
  const named = namedText === text ? written : parsedJson(namedText);
  return isFamily(named)
    ? { ...named, documents: named.documents.map((document) => withAccess(document)) }
    : null;
}

function isFamily(value: unknown): value is Family {
  return isRecord(value) && Array.isArray(value.people) && Array.isArray(value.documents);
}

function withAccess(document: FamilyDocument & StoredLevel): FamilyDocument {
  const { isReserved: _isReserved, ...known } = document;
  const access = writtenAccess(document);
  return { ...known, ...(access != null && { access }) };
}

type StoredLevel = { isReserved?: boolean };
