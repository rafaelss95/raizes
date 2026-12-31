import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { CitedPerson, DocumentMatter } from '#source/client/family/document-record';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedDocument, RecordedFamily } from '#source/family-file/recorded-family';
import { DocumentRole, MatterKind } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { listedText } from '#source/client/texts/stories-texts';
import { doubtOf, namesOf, treeIdsOf } from '#source/family-file/recorded-family';
import { birthCard } from '#source/family-file/written-cards';

const YEAR_PATTERN = /\d{4}/u;
const topics: ReadonlyMap<MatterKind, DiscoveryTopic> = new Map([
  [MatterKind.ARREST, DiscoveryTopic.CRIME],
  [MatterKind.ARREST_ORDER, DiscoveryTopic.CRIME],
  [MatterKind.COMPLAINTS, DiscoveryTopic.CRIME],
  [MatterKind.INHERITANCE, DiscoveryTopic.DISPUTE],
  [MatterKind.INQUIRY, DiscoveryTopic.CRIME],
  [MatterKind.RAID, DiscoveryTopic.SLAVERY],
  [MatterKind.STOPPED_CASE, DiscoveryTopic.DISPUTE],
]);

export function matterDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  return recorded.documents.flatMap((document) =>
    (document.record.matters ?? []).flatMap((matter) => {
      const topic = topics.get(matter.kind);
      return topic == null ? [] : matterDiscovery(matter, topic, document, recorded);
    }),
  );
}

function ageSentences(
  subjectIds: ReadonlyArray<string>,
  year: string,
  { byId }: RecordedFamily,
): ReadonlyArray<string> {
  const people = subjectIds.length === 1 ? subjectIds.flatMap((id) => byId.get(id) ?? []) : [];
  return people.flatMap((person) => {
    const [birthYear] = YEAR_PATTERN.exec(birthCard(person)) ?? [];
    return birthYear == null
      ? []
      : [recordedTexts.ageThen(person.name, numberFrom(year) - numberFrom(birthYear))];
  });
}

function matterDiscovery(
  { kind, placeId = '', text, year: ownYear }: DocumentMatter,
  topic: DiscoveryTopic,
  { id, record, year: documentYear }: RecordedDocument,
  recorded: RecordedFamily,
): ReadonlyArray<Discovery> {
  const { byId, stored } = recorded;
  const subjects = record.people.filter(
    ({ match, role }: CitedPerson) => role === DocumentRole.SUBJECT && match != null,
  );
  const subjectIds = treeIdsOf(subjects, recorded);
  if (subjectIds.length === 0) {
    return [];
  }
  const year = ownYear ?? documentYear;
  const place = stored.places[placeId]?.name;
  const toldIds = treeIdsOf(record.people, recorded).filter((personId) =>
    text.includes(byId.get(personId)?.name ?? ''),
  );
  const doubt = doubtOf(subjects);
  return [
    {
      documentIds: [id],
      id: `${kind}-${id}`,
      label: [recordedTexts.matterLabels[kind], place ?? [], year].flat().join(', '),
      personIds: [...new Set([subjectIds, toldIds].flat())],
      text: [text, ageSentences(subjectIds, year, recorded)].flat().join(' '),
      title: listedText(namesOf(subjectIds, recorded)),
      topic,
      ...(doubt != null && { warning: doubt }),
    },
  ];
}
