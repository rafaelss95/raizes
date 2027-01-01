import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { ReservedReaders } from '#source/client/scenes/documents/reserved-readers';
import { callApi, jsonOptions, listAt } from '#source/client/app/api-client';
import { isGuestPage } from '#source/client/app/guest-page';
import {
  DocumentAccess,
  isLockedDocument,
  reservedAccess,
} from '#source/client/family/document-access';
import {
  reservedReadersFrom,
  setReservedReaders,
} from '#source/client/scenes/documents/reserved-readers';
import { isRecord } from '#source/infrastructure/json-values';
import { DOCUMENTS_PATH } from '#source/infrastructure/wire-format';

const START_WAIT_IN_MILLISECONDS = 4000;

export async function loadDocuments(): Promise<LoadedDocuments | null> {
  if (isGuestPage()) {
    return null;
  }
  const signal = AbortSignal.timeout(START_WAIT_IN_MILLISECONDS);
  const { body, failure } = await callApi(DOCUMENTS_PATH, { signal });
  return failure == null
    ? {
        documents: listAt(body, 'documents').filter((document) => isDocument(document)),
        readers: reservedReadersFrom(body),
        reservedIds: new Set(listAt(body, 'reservedIds')),
      }
    : null;
}

export async function saveDocumentLevel(
  id: string,
  access: DocumentAccess,
): Promise<string | null> {
  const isReserved = access === DocumentAccess.RESERVED;
  const { failure } = await callApi(`${DOCUMENTS_PATH}/${id}`, jsonOptions('PUT', { isReserved }));
  return failure;
}

export function withLoadedDocuments(family: Family, loaded: LoadedDocuments | null): Family {
  if (loaded == null) {
    return family;
  }
  setReservedReaders(loaded.readers);
  const opened = new Map(loaded.documents.map((document) => [document.id, document]));
  return {
    ...family,
    documents: family.documents.map((document) => {
      const shown = opened.get(document.id) ?? document;
      const access = reservedAccess(loaded.reservedIds.has(document.id));
      return isLockedDocument(shown) ? shown : { ...shown, access };
    }),
  };
}

function isDocument(value: unknown): value is FamilyDocument {
  return isRecord(value) && typeof value.id === 'string' && Array.isArray(value.passages);
}

export type LoadedDocuments = {
  documents: ReadonlyArray<FamilyDocument>;
  readers: ReservedReaders;
  reservedIds: ReadonlySet<unknown>;
};
