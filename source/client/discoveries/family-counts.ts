import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { knownPlace } from '#source/client/family/known-places';
import { normalizedText } from '#source/client/family/names';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/stories-texts';

const LEAST_COUNT = 2;
const NEXT_NAME_COUNT = 2;
const { records } = discoveriesTexts;

export function cityCards(): ReadonlyArray<DiscoveryCard> {
  const { people, places } = family();
  const cityIds = people.flatMap((person) => cityIdsOf(person));
  const counts = countsOf(cityIds, (id) => id);
  const { first, names } = leadersOf(counts);
  return first < LEAST_COUNT
    ? []
    : [
        cardOf({
          label: records.cities,
          text: discoveriesTexts.cities(names.length, first),
          title: listedText(names.map((id) => places[id]?.name ?? '').toSorted(compareNames)),
        }),
      ];
}

export function nameCards(): ReadonlyArray<DiscoveryCard> {
  const { people } = family();
  const firstNames = people.flatMap(({ isPlaceholder, name }) =>
    isPlaceholder === true ? [] : name.split(' ').slice(0, 1),
  );
  const counts = countsOf(firstNames, normalizedText);
  const { first, names } = leadersOf(counts);
  const next = counts
    .filter(({ count }) => count < first && count >= LEAST_COUNT)
    .slice(0, NEXT_NAME_COUNT);
  return first < LEAST_COUNT
    ? []
    : [
        cardOf({
          label: records.names,
          text: next.length === 0 ? '' : discoveriesTexts.nextNames(next),
          title: discoveriesTexts.nameCount(listedText(names), first),
        }),
      ];
}

function cityIdsOf({ places = [] }: Person): ReadonlyArray<string> {
  const known = family().places;
  const ids = places.flatMap(({ place }) => knownPlace(known, place)?.placeId ?? []);
  return [...new Set(ids.filter((id) => known[id]?.area == null))];
}

function compareNames(one: string, other: string): number {
  return one.localeCompare(other);
}

function countsOf(
  texts: ReadonlyArray<string>,
  keyOf: (text: string) => string,
): ReadonlyArray<Count> {
  return [...groupedBy(texts, keyOf).values()]
    .map((group) => ({ count: group.length, name: group.at(0) ?? '' }))
    .toSorted((one, other) => other.count - one.count);
}

function leadersOf(counts: ReadonlyArray<Count>): Leaders {
  const first = counts.at(0)?.count ?? 0;
  const names = counts.flatMap(({ count, name }) => (count === first ? [name] : []));
  return { first, names: names.toSorted(compareNames) };
}

type Count = { count: number; name: string };

type Leaders = { first: number; names: ReadonlyArray<string> };
