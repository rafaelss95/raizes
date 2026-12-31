import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Discovery } from '#source/client/family/family-types';
import type { EnslavedHouse, EnslavedPerson } from '#source/family-file/enslaved-houses';
import type { RecordedFamily } from '#source/family-file/recorded-family';
import { DiscoveryTopic, Sex } from '#source/client/family/family-types';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { listedText } from '#source/client/texts/stories-texts';
import { BirthLand, enslavedHouses } from '#source/family-file/enslaved-houses';
import { namesOf } from '#source/family-file/recorded-family';

const LARGEST_AGE_ERROR = 2;
const { life } = recordedTexts;

export function lifeDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  const houses = enslavedHouses(recorded);
  return houses.flatMap((from) =>
    houses.flatMap((to) => {
      const childId = to.ownerIds.find((id) => parentIn(id, from, recorded) != null);
      return from === to || childId == null
        ? []
        : sharedLives(from, to).flatMap((shared) => lifeDiscovery(shared, childId, recorded));
    }),
  );
}

function appearancesIn(house: EnslavedHouse): ReadonlyArray<Appearance> {
  return house.entries.flatMap(({ document, ownerIds, people }) =>
    people.flatMap((person) =>
      person.isUnread || person.age.length === 0
        ? []
        : [{ documentId: document.id, ownerIds, person, year: document.year }],
    ),
  );
}

function birthYear({ person, year }: Appearance): number {
  return numberFrom(year) - person.years;
}

function isSameLife(one: Appearance, other: Appearance): boolean {
  const lands = new Set([one.person.land, other.person.land]);
  return (
    one.person.key === other.person.key &&
    (lands.size === 1 || lands.has(BirthLand.UNKNOWN)) &&
    Math.abs(birthYear(one) - birthYear(other)) <= LARGEST_AGE_ERROR
  );
}

function lifeDiscovery(
  { after, before }: SharedLife,
  childId: string,
  recorded: RecordedFamily,
): ReadonlyArray<Discovery> {
  const [first, ...later] = before;
  const [moved] = after;
  if (first == null || moved == null) {
    return [];
  }
  const [ownerId = ''] = first.ownerIds;
  const [owner = '', child = ''] = namesOf([ownerId, childId], recorded);
  const isDaughter = recorded.byId.get(childId)?.sex === Sex.FEMALE;
  const documentIds = [before, after].flat().map(({ documentId }) => documentId);
  return [
    {
      documentIds,
      id: `life-${first.documentId}-${first.person.key}`,
      label: life.label(new Set(documentIds).size),
      personIds: [ownerId, childId],
      text: [
        life.start(first.person.age, first.year, owner),
        later.length === 0 ? [] : life.still(listedText(later.map(({ year }) => year))),
        life.later(moved.year, moved.person.age, child, life.relation(isDaughter, owner)),
      ]
        .flat()
        .join(' '),
      title: first.person.name,
      topic: DiscoveryTopic.SLAVERY,
      warning: life.warning,
    },
  ];
}

function parentIn(
  personId: string,
  { ownerIds }: EnslavedHouse,
  { byId }: RecordedFamily,
): string | undefined {
  const { father, mother } = byId.get(personId) ?? {};
  return [father, mother].find((id) => id != null && ownerIds.includes(id));
}

function sharedLives(from: EnslavedHouse, to: EnslavedHouse): ReadonlyArray<SharedLife> {
  const earlier = appearancesIn(from);
  const starts = appearancesIn(to).filter(
    (one, index, all) => all.findIndex((other) => isSameLife(one, other)) === index,
  );
  return starts.flatMap((start) => {
    const before = earlier.filter(
      (one) => numberFrom(one.year) < numberFrom(start.year) && isSameLife(one, start),
    );
    const isUnclear = new Set(before.map(({ documentId }) => documentId)).size < before.length;
    const after = appearancesIn(to).filter((one) => isSameLife(one, start));
    return before.length === 0 || isUnclear ? [] : [{ after, before }];
  });
}

type Appearance = {
  documentId: string;
  ownerIds: ReadonlyArray<string>;
  person: EnslavedPerson;
  year: string;
};

type SharedLife = { after: ReadonlyArray<Appearance>; before: ReadonlyArray<Appearance> };
