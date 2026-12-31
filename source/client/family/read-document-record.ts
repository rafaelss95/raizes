import type {
  CitedPerson,
  DocumentFact,
  DocumentRecord,
  PassageLines,
  WrittenPlace,
} from '#source/client/family/document-record';
import {
  DocumentFactKind,
  DocumentRole,
  MaritalStatus,
  UnreadField,
} from '#source/client/family/document-record';
import { cleanTextAt, isRecord, listIn, valueAt } from '#source/infrastructure/json-values';

const ID_LENGTH = 80;
const MAXIMUM_COUNT = 80;
const TEXT_LENGTH = 300;

export function documentRecordOrNull(value: unknown): DocumentRecord | null {
  return isRecord(value)
    ? {
        facts: listAt(value, 'facts').flatMap((fact) => factOrNull(fact) ?? []),
        people: listAt(value, 'people').flatMap((person) => citedPersonOrNull(person) ?? []),
      }
    : null;
}

function citedPersonOrNull(value: unknown): CitedPerson | null {
  const id = cleanTextAt(value, 'id', ID_LENGTH);
  const name = textAt(value, 'name');
  const role = memberAt(value, 'role', Object.values(DocumentRole));
  if (id.length === 0 || name == null || role == null) {
    return null;
  }
  const match = matchOrNull(valueAt(value, 'match'));
  const of = textAt(value, 'of');
  const unreadFields = listAt(value, 'unread');
  const unread = Object.values(UnreadField).filter((field) => unreadFields.includes(field));
  return {
    ...writtenDetails(value),
    id,
    name,
    places: placesAt(value),
    role,
    ...(valueAt(value, 'isDeceased') === true && { isDeceased: true }),
    ...(match != null && { match }),
    ...(of != null && { of }),
    ...(unread.length > 0 && { unread }),
  };
}

function factOrNull(value: unknown): DocumentFact | null {
  const kind = memberAt(value, 'kind', Object.values(DocumentFactKind));
  const date = textAt(value, 'date');
  const of = textAt(value, 'of');
  const place = placeOrNull(valueAt(value, 'place'));
  return kind == null
    ? null
    : {
        kind,
        places: placesAt(value),
        ...(date != null && { date }),
        ...(of != null && { of }),
        ...(place != null && { place }),
      };
}

function listAt(value: unknown, key: string): ReadonlyArray<unknown> {
  return listIn(valueAt(value, key)).slice(0, MAXIMUM_COUNT);
}

function matchOrNull(value: unknown): CitedPerson['match'] | null {
  const personId = cleanTextAt(value, 'personId', ID_LENGTH);
  const reason = textAt(value, 'reason');
  return personId.length === 0
    ? null
    : {
        personId,
        ...(valueAt(value, 'isProbable') === true && { isProbable: true }),
        ...(reason != null && { reason }),
      };
}

function memberAt<T extends string>(
  value: unknown,
  key: string,
  members: ReadonlyArray<T>,
): T | null {
  const written = valueAt(value, key);
  return members.find((member) => member === written) ?? null;
}

function placeOrNull(value: unknown): WrittenPlace | null {
  const name = textAt(value, 'name');
  const placeId = textAt(value, 'placeId');
  return name == null ? null : { name, ...(placeId != null && { placeId }) };
}

function placesAt(value: unknown): ReadonlyArray<PassageLines> {
  return listAt(value, 'places').flatMap((place) => {
    const [firstLine, lastLine, passage] = ['firstLine', 'lastLine', 'passage'].map((key) =>
      valueAt(place, key),
    );
    return isIndex(firstLine) && isIndex(lastLine) && isIndex(passage)
      ? [{ firstLine, lastLine, passage }]
      : [];
  });
}

function isIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function textAt(value: unknown, key: string): string | null {
  return cleanTextAt(value, key, TEXT_LENGTH) || null;
}

function writtenDetails(value: unknown): Partial<CitedPerson> {
  const age = textAt(value, 'age');
  const birthplace = placeOrNull(valueAt(value, 'birthplace'));
  const maritalStatus = memberAt(value, 'maritalStatus', Object.values(MaritalStatus));
  const occupation = textAt(value, 'occupation');
  const residence = placeOrNull(valueAt(value, 'residence'));
  return {
    ...(age != null && { age }),
    ...(birthplace != null && { birthplace }),
    ...(maritalStatus != null && { maritalStatus }),
    ...(occupation != null && { occupation }),
    ...(residence != null && { residence }),
  };
}
