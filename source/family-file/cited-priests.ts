import type { CitedPerson } from '#source/client/family/document-record';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedDocument, RecordedFamily } from '#source/family-file/recorded-family';
import { DocumentRole, MatterKind } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { listedText } from '#source/client/texts/stories-texts';
import { placeNameOf, yearsSpan } from '#source/family-file/enslaved-houses';
import { matterTextsOf, namesOf, parentsOf, treeIdsOf } from '#source/family-file/recorded-family';

const NAME_KEY_LENGTH = 2;
const { priest } = recordedTexts;

export function priestDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  const cited = recorded.documents.flatMap((document) =>
    document.record.people.flatMap((person) =>
      person.match == null ? [{ document, key: keyOf(person, recorded), person }] : [],
    ),
  );
  return [...groupedBy(cited, ({ key }) => key).values()].flatMap((mentions) =>
    mentions.some(({ person }) => priest.pattern.test(person.occupation ?? ''))
      ? priestDiscovery(mentions, recorded)
      : [],
  );
}

function keyOf({ name }: CitedPerson, { names }: RecordedFamily): string {
  return name
    .split(' ')
    .slice(0, NAME_KEY_LENGTH)
    .map((word) => names.keyOf(word))
    .join(' ');
}

function placeAndYears(
  documents: ReadonlyArray<RecordedDocument>,
  recorded: RecordedFamily,
): ReadonlyArray<string> {
  const places = documents.map((document) => placeNameOf(document, recorded));
  return [places.find(Boolean) ?? [], yearsSpan(documents.map(({ year }) => year))].flat();
}

function priestDiscovery(
  mentions: ReadonlyArray<PriestMention>,
  recorded: RecordedFamily,
): ReadonlyArray<Discovery> {
  const linked = mentions.filter(
    (mention) => parentIdsOf(mention, recorded).length + siblingIdsOf(mention, recorded).length > 0,
  );
  const [first] = linked;
  if (first == null) {
    return [];
  }
  const parentIds = [...new Set(linked.flatMap((mention) => parentIdsOf(mention, recorded)))];
  const siblingIds = [...new Set(linked.flatMap((mention) => siblingIdsOf(mention, recorded)))];
  const documents = [...new Set(linked.map(({ document }) => document))];
  const isVicar = mentions.some(({ person }) => priest.vicarPattern.test(person.occupation ?? ''));
  const texts = documents.flatMap(({ record }) => matterTextsOf(record, MatterKind.PRIESTHOOD));
  return [
    {
      documentIds: documents.map(({ id }) => id),
      id: `priest-${first.document.id}`,
      label: [isVicar ? priest.vicar : priest.title, placeAndYears(documents, recorded)]
        .flat()
        .join(', '),
      personIds: [parentIds, siblingIds].flat(),
      text: [
        parentIds.length === 0 ? [] : priest.childOf(listedText(namesOf(parentIds, recorded))),
        siblingIds.length === 0 ? [] : siblingText(linked, siblingIds, recorded),
        texts,
      ]
        .flat()
        .join(' '),
      title: longestName(mentions, recorded),
      topic: DiscoveryTopic.WORK,
    },
  ];
}

function longestName(mentions: ReadonlyArray<PriestMention>, { names }: RecordedFamily): string {
  const written = mentions.map(({ person }) => names.read(person.name));
  return written.toSorted((one, other) => other.length - one.length).at(0) ?? '';
}

function parentIdsOf(
  { document, person }: PriestMention,
  recorded: RecordedFamily,
): ReadonlyArray<string> {
  return treeIdsOf(parentsOf(person, document.record), recorded);
}

function siblingText(
  linked: ReadonlyArray<PriestMention>,
  siblingIds: ReadonlyArray<string>,
  recorded: RecordedFamily,
): string {
  const homeYears = linked.flatMap((mention) =>
    siblingIdsOf(mention, recorded).length === 0 ? [] : [mention.document.year],
  );
  return priest.siblingOf(listedText(namesOf(siblingIds, recorded)), listedText(homeYears));
}

function siblingIdsOf(
  { document, person }: PriestMention,
  recorded: RecordedFamily,
): ReadonlyArray<string> {
  const siblings = document.record.people.filter(
    ({ of, role }) => of === person.id && role === DocumentRole.SIBLING,
  );
  return treeIdsOf(siblings, recorded);
}

type PriestMention = { document: RecordedDocument; key: string; person: CitedPerson };
