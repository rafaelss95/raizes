import type {
  CitedPerson,
  DocumentRecord,
  MatterKind,
} from '#source/client/family/document-record';
import type { StoredFamily, StoredPerson } from '#source/family-file/stored-family';
import { DocumentRole } from '#source/client/family/document-record';
import { nameReaderOf } from '#source/family-file/written-names';

const parentRoles = new Set([DocumentRole.FATHER, DocumentRole.MOTHER]);
const YEAR_PATTERN = /\d{4}/u;

export function namesOf(
  ids: ReadonlyArray<string>,
  { byId }: RecordedFamily,
): ReadonlyArray<string> {
  return ids.map((id) => byId.get(id)?.name ?? '');
}

export function recordedFamily(stored: StoredFamily): RecordedFamily {
  const documents = stored.documents.flatMap((document) => {
    const [year] = YEAR_PATTERN.exec(document.year) ?? [];
    const { id, record, title } = document;
    return record == null || year == null ? [] : [{ id, record, title, year }];
  });
  return {
    byId: new Map(stored.people.map((person) => [person.id, person])),
    documents: documents.toSorted((one, other) => one.year.localeCompare(other.year)),
    names: nameReaderOf(stored),
    stored,
  };
}

export function coupleOf(
  person: CitedPerson,
  { people }: DocumentRecord,
): ReadonlyArray<CitedPerson> {
  const partners = people.filter(
    ({ id, of, role }) =>
      (role === DocumentRole.SPOUSE && of === person.id) ||
      (person.role === DocumentRole.SPOUSE && person.of === id),
  );
  return [person, ...partners];
}

export function parentsOf(person: CitedPerson, record: DocumentRecord): ReadonlyArray<CitedPerson> {
  const { people } = record;
  const head = people.find(({ id }) => id === person.of);
  return person.role === DocumentRole.CHILD && head != null
    ? coupleOf(head, record)
    : people.filter(({ of, role }) => of === person.id && parentRoles.has(role));
}

export function matterTextsOf(
  { matters = [] }: DocumentRecord,
  wanted: MatterKind,
): ReadonlyArray<string> {
  const told = matters.filter(({ kind }) => kind === wanted);
  return told.map(({ text }) => text);
}

export function treeIdsOf(
  cited: ReadonlyArray<CitedPerson>,
  { byId }: RecordedFamily,
): ReadonlyArray<string> {
  const ids = cited.flatMap(({ match }) => match?.personId ?? []);
  return [...new Set(ids)].filter((id) => byId.get(id)?.isDeceased === true);
}

export function doubtOf(cited: ReadonlyArray<CitedPerson>): string | undefined {
  return cited.find(({ match }) => match?.isProbable === true)?.match?.reason;
}

export type RecordedDocument = { id: string; record: DocumentRecord; title: string; year: string };

export type RecordedFamily = {
  byId: ReadonlyMap<string, StoredPerson>;
  documents: ReadonlyArray<RecordedDocument>;
  names: ReturnType<typeof nameReaderOf>;
  stored: StoredFamily;
};
