import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { CitedPerson } from '#source/client/family/document-record';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedDocument, RecordedFamily } from '#source/family-file/recorded-family';
import { DocumentRole, MatterKind, UnreadField } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { listedText } from '#source/client/texts/joined-text';
import { agedText, recordedTexts } from '#source/client/texts/recorded-texts';
import {
  coupleOf,
  doubtOf,
  matterTextsOf,
  namesOf,
  treeIdsOf,
} from '#source/family-file/recorded-family';
import { firstNameOf } from '#source/family-file/written-names';

const AGE_PATTERN = /^(?<count>\d+)\s+(?<unit>\p{Letter}+)/u;
const LISTED_YEAR_COUNT = 2;
const YEARS_PATTERN = /^anos?$/iu;
const { house } = recordedTexts;

export enum BirthLand {
  AFRICA = 'africa',
  BRAZIL = 'brazil',
  UNKNOWN = 'unknown',
}

export function enslavedHouses(recorded: RecordedFamily): ReadonlyArray<EnslavedHouse> {
  const entries = recorded.documents.flatMap((document) => entriesOf(document, recorded));
  const houses: EnslavedHouse[] = [];
  for (const entry of entries) {
    const known = houses.findIndex(({ ownerIds }) =>
      ownerIds.some((id) => entry.ownerIds.includes(id)),
    );
    const { entries: earlier = [], ownerIds = [] } = houses[known] ?? {};
    const joined = {
      entries: [...earlier, entry],
      ownerIds: [...new Set([ownerIds, entry.ownerIds].flat())],
    };
    houses.splice(known === -1 ? houses.length : known, 1, joined);
  }
  return houses;
}

export function houseDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  return enslavedHouses(recorded)
    .map((shown) => houseDiscovery(shown, recorded))
    .toReversed();
}

export function yearsSpan(years: ReadonlyArray<string>): string {
  const [first = ''] = years;
  const distinct = [...new Set(years)];
  return distinct.length <= LISTED_YEAR_COUNT
    ? listedText(distinct)
    : recordedTexts.span(first, distinct.at(-1) ?? first);
}

export function placeNameOf(
  { record, title }: RecordedDocument,
  { stored }: RecordedFamily,
): string {
  const { facts, matters = [] } = record;
  const placeId = [
    matters.map((matter) => matter.placeId),
    facts.map(({ place }) => place?.placeId),
  ]
    .flat()
    .find((id) => id != null);
  const names = Object.values(stored.places).map(({ name }) => name);
  return stored.places[placeId ?? '']?.name ?? names.find((name) => title.includes(name)) ?? '';
}

function agedNames(people: ReadonlyArray<EnslavedPerson>): string {
  const seen = new Set<string>();
  const oldestFirst = people
    .toSorted((one, other) => other.years - one.years)
    .map((person) => {
      const isRepeated = seen.has(person.name) && !person.isUnread;
      seen.add(person.name);
      return { age: person.age, name: isRepeated ? house.another(person.name) : person.name };
    });
  return agedText(
    [...groupedBy(oldestFirst, ({ age }) => age)].map(([age, group]) => ({
      age,
      names: listedText(group.map(({ name }) => name)),
    })),
  );
}

function ageOf({ age = '' }: CitedPerson): WrittenAge {
  const { count, unit = '' } = AGE_PATTERN.exec(age)?.groups ?? {};
  const isInYears = YEARS_PATTERN.test(unit);
  const years = isInYears ? numberFrom(count) : 0;
  return {
    age:
      years === 1
        ? '1 ano'
        : age
            .split(' ')
            .map((word) => recordedTexts.ageWord(word))
            .join(' '),
    years,
  };
}

function birthLandOf({ birthplace, name }: CitedPerson): BirthLand {
  const words = [name.split(' '), birthplace?.name.split(' ') ?? []].flat();
  if (words.some((word) => recordedTexts.african.test(word))) {
    return BirthLand.AFRICA;
  }
  const isBrazilian = words.some((word) => recordedTexts.brazilian.test(word));
  return isBrazilian || birthplace?.placeId != null ? BirthLand.BRAZIL : BirthLand.UNKNOWN;
}

function entriesOf(
  document: RecordedDocument,
  recorded: RecordedFamily,
): ReadonlyArray<HouseEntry> {
  const { people } = document.record;
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const texts = matterTextsOf(document.record, MatterKind.SLAVERY);
  const enslaved = people.filter(({ role }) => role === DocumentRole.ENSLAVED);
  const entries = [...groupedBy(enslaved, ({ of }) => of)].flatMap(([of, group]) => {
    const owner = of == null ? null : peopleById.get(of);
    const owners = owner == null ? [] : coupleOf(owner, document.record);
    const ownerIds = treeIdsOf(owners.slice(0, 1), recorded);
    return ownerIds.length === 0
      ? []
      : [
          {
            document,
            doubt: doubtOf(owners),
            ownerIds: treeIdsOf(owners, recorded),
            people: group.map((person) => enslavedPerson(person, recorded)),
            texts: texts.filter((text) => toldIds(text, ownerIds, recorded).length > 0),
          },
        ];
  });
  if (entries.length > 0 || texts.length === 0) {
    return entries;
  }
  return [
    {
      document,
      doubt: doubtOf(people),
      ownerIds: toldIds(texts.join(' '), treeIdsOf(people, recorded), recorded),
      people: [],
      texts,
    },
  ];
}

function enslavedPerson(person: CitedPerson, { names }: RecordedFamily): EnslavedPerson {
  const first = firstNameOf(person.name);
  const isUnread = person.unread?.includes(UnreadField.NAME) === true;
  return {
    ...ageOf(person),
    isUnread,
    key: names.keyOf(first),
    land: birthLandOf(person),
    name: isUnread ? house.unread : names.read(first),
  };
}

function houseDiscovery({ entries, ownerIds }: EnslavedHouse, recorded: RecordedFamily): Discovery {
  const documents = [...new Set(entries.map(({ document }) => document))];
  const years = documents.map(({ year }) => year);
  const place =
    documents.map((document) => placeNameOf(document, recorded)).find((name) => name.length > 0) ??
    '';
  const counts = [...groupedBy(entries, ({ document }) => document.year)].flatMap(
    ([year, ofYear]) => {
      const count = ofYear.flatMap(({ people }) => people).length;
      return count === 0 ? [] : [{ count, year }];
    },
  );
  const doubt = entries.find((entry) => entry.doubt != null)?.doubt;
  return {
    account: houseAccount(entries),
    documentIds: documents.map(({ id }) => id),
    id: `house-${ownerIds.join('-')}`,
    label: [place, yearsSpan(years)].filter((part) => part.length > 0).join(', '),
    personIds: ownerIds,
    text: counts.length === 0 ? '' : house.counted(counts),
    title: listedText(namesOf(ownerIds, recorded)),
    topic: DiscoveryTopic.SLAVERY,
    ...(doubt != null && { warning: doubt }),
  };
}

function houseAccount(entries: ReadonlyArray<HouseEntry>): string {
  const paragraphs = entries.map(({ document, people, texts }) =>
    [people.length === 0 ? [] : peopleSentences(document.year, people), texts].flat().join(' '),
  );
  return paragraphs.join('\n');
}

function peopleSentences(
  year: string,
  people: ReadonlyArray<EnslavedPerson>,
): ReadonlyArray<string> {
  const byLand = groupedBy(people, ({ land }) => land);
  const unknown = byLand.get(BirthLand.UNKNOWN) ?? [];
  if (unknown.length === people.length) {
    return [house.named(year, agedNames(people), people.length)];
  }
  const tellers = [
    [BirthLand.AFRICA, house.fromAfrica],
    [BirthLand.BRAZIL, house.fromBrazil],
    [BirthLand.UNKNOWN, house.fromUnknown],
  ] as const;
  const told = tellers.flatMap(([land, tell]) => {
    const group = byLand.get(land) ?? [];
    return group.length === 0 ? [] : [tell(agedNames(group), group.length)];
  });
  return [house.start(year, people.length), ...told];
}

function toldIds(
  text: string,
  ids: ReadonlyArray<string>,
  { byId }: RecordedFamily,
): ReadonlyArray<string> {
  return ids.filter((id) => text.includes(byId.get(id)?.name ?? ''));
}

export type EnslavedHouse = { entries: ReadonlyArray<HouseEntry>; ownerIds: ReadonlyArray<string> };

export type EnslavedPerson = {
  age: string;
  isUnread: boolean;
  key: string;
  land: BirthLand;
  name: string;
  years: number;
};

type HouseEntry = {
  document: RecordedDocument;
  doubt: string | undefined;
  ownerIds: ReadonlyArray<string>;
  people: ReadonlyArray<EnslavedPerson>;
  texts: ReadonlyArray<string>;
};

type WrittenAge = { age: string; years: number };
