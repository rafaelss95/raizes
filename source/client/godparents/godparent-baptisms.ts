import type { CitedPerson, DocumentRecord } from '#source/client/family/document-record';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { DocumentFactKind, DocumentRole, UnreadField } from '#source/client/family/document-record';
import { family, findPerson } from '#source/client/family/family-store';
import { godparentWithSpouse } from '#source/client/family/godparent-groups';
import { daySpanOf } from '#source/client/family/written-dates';
import { godparentKey, nameWords } from '#source/client/godparents/godparent-key';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { PaperGroup, paperGroupOf } from '#source/client/texts/archive-texts';
import { godparentRemark } from '#source/client/texts/godparent-texts';
import { maritalStatusText, recordedFactsTexts } from '#source/client/texts/recorded-facts-texts';

const DATE_PATTERN = /(?:\d{2}\/){0,2}\d{4}/u;
const PART_SEPARATOR = ', ';
const godparentRoles: ReadonlySet<DocumentRole> = new Set([
  DocumentRole.GODFATHER,
  DocumentRole.GODMOTHER,
]);
const parentRoles: ReadonlySet<DocumentRole> = new Set([DocumentRole.FATHER, DocumentRole.MOTHER]);

export function baptismsWithGodparent(key: string): ReadonlyArray<GodparentBaptism> {
  const documents = shownDocuments();
  const ofPeople = family().people.flatMap((person) => personBaptisms(person, documents));
  const ofRecords = documents.flatMap((document) => recordBaptisms(document));
  return [ofPeople, ofRecords]
    .flat()
    .filter((baptism) => baptism.key === key)
    .toSorted((one, other) => dayOf(one) - dayOf(other));
}

function baptismDocuments(
  { factSources, id }: Person,
  documents: ReadonlyArray<FamilyDocument>,
): ReadonlyArray<FamilyDocument> {
  const sources = new Set(factSources?.baptism);
  const told = documents.filter((document) => sources.has(document.id));
  return told.length > 0
    ? told
    : documents.filter(
        ({ kind, ownerIds }) => ownerIds.includes(id) && paperGroupOf(kind) === PaperGroup.BAPTISMS,
      );
}

function baptizedChild(
  person: Person | null,
  { id, name }: CitedPerson,
  record: DocumentRecord,
): BaptizedChild {
  const moment = person?.baptism ?? recordedMoment(record, id);
  return person == null
    ? { childId: null, childName: name, moment, parents: recordedParents(record, id) }
    : { childId: person.id, childName: person.name, moment, parents: '' };
}

function baptizedPerson(
  { match, name }: CitedPerson,
  ownerIds: ReadonlyArray<string>,
): Person | null {
  const [firstName] = nameWords(name);
  const ownerId = ownerIds.find((id) => nameWords(findPerson(id)?.name ?? '').at(0) === firstName);
  return findPerson(match?.personId ?? ownerId) ?? null;
}

function dayOf({ moment }: GodparentBaptism): number {
  const [date = ''] = DATE_PATTERN.exec(moment) ?? [];
  return daySpanOf(date)?.start ?? Number.MAX_SAFE_INTEGER;
}

function personBaptisms(
  person: Person,
  documents: ReadonlyArray<FamilyDocument>,
): ReadonlyArray<GodparentBaptism> {
  const { baptism = '', godparents = [], id: baptismId, name: childName } = person;
  return godparents.flatMap((godparent) =>
    godparent.name == null
      ? []
      : [
          {
            childId: baptismId,
            childName,
            documents: baptismDocuments(person, documents),
            key: godparentKey({ baptismId, name: godparent.name }),
            moment: baptism,
            name: godparent.name,
            note: godparentRemark(godparentWithSpouse(godparent, godparents)),
            parents: '',
          },
        ],
  );
}

function recordBaptisms(document: FamilyDocument): ReadonlyArray<GodparentBaptism> {
  const { record } = document;
  const people = new Map(record?.people.map((cited) => [cited.id, cited]));
  return (record?.people ?? []).flatMap((godparent) => {
    const child = people.get(godparent.of ?? '');
    const isOutsider = godparentRoles.has(godparent.role) && godparent.match == null;
    return record != null && child != null && isOutsider
      ? recordedBaptism({ child, document, godparent, record })
      : [];
  });
}

function recordedBaptism({
  child,
  document,
  godparent,
  record,
}: RecordedGodparent): ReadonlyArray<GodparentBaptism> {
  const { name, unread = [] } = godparent;
  const person = baptizedPerson(child, document.ownerIds);
  if (person?.godparents != null) {
    return [];
  }
  return [
    {
      documents: [document],
      key: godparentKey({
        baptismId: `${document.id}-${child.id}`,
        isUnread: unread.includes(UnreadField.NAME),
        name,
      }),
      name,
      note: recordedStatus(godparent),
      ...baptizedChild(person, child, record),
    },
  ];
}

function recordedMoment({ facts }: DocumentRecord, childId: string): string {
  const fact = facts.find(
    ({ kind, of = childId }) => kind === DocumentFactKind.BAPTISM && of === childId,
  );
  const { name, placeId = '' } = fact?.place ?? {};
  return [fact?.date, family().places[placeId]?.name ?? name]
    .filter((part) => part != null)
    .join(PART_SEPARATOR);
}

function recordedParents({ people }: DocumentRecord, childId: string): string {
  const names = people.flatMap(({ name, of, role }) =>
    of === childId && parentRoles.has(role) ? [name] : [],
  );
  return recordedFactsTexts.parents(names, null);
}

function recordedStatus({ maritalStatus, role }: CitedPerson): string {
  return maritalStatus == null
    ? ''
    : maritalStatusText(maritalStatus, role === DocumentRole.GODMOTHER);
}

type BaptizedChild = { childId: string | null; childName: string; moment: string; parents: string };

export type GodparentBaptism = BaptizedChild & GodparentInDocuments;

type GodparentInDocuments = {
  documents: ReadonlyArray<FamilyDocument>;
  key: string;
  name: string;
  note: string;
};

type RecordedGodparent = {
  child: CitedPerson;
  document: FamilyDocument;
  godparent: CitedPerson;
  record: DocumentRecord;
};
