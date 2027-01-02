import type {
  AncestorOrigins,
  OriginPerson,
  OriginPlace,
} from '#source/client/family/ancestor-origins';
import { OriginClue, totalShare, UNKNOWN_KEY } from '#source/client/family/ancestor-origins';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { Country } from '#source/client/texts/origin-texts';

export const CIRCLE_LENGTH = 100;
const LARGEST_GAP_IN_PERCENT = 0.8;
const NAMED_PLACES = 2;
const SMALL_SLICE_PART_COUNT = 2;

export enum OriginColor {
  BRAZIL = 'brazil',
  FRANCE = 'france',
  ITALY = 'italy',
  OTHER = 'other',
  PORTUGAL = 'portugal',
  RESERVED = 'reserved',
  SPAIN = 'spain',
  UNKNOWN = 'unknown',
}

const countryColors = new Map<string, OriginColor>([
  [Country.BRAZIL, OriginColor.BRAZIL],
  [Country.FRANCE, OriginColor.FRANCE],
  [Country.ITALY, OriginColor.ITALY],
  [Country.PORTUGAL, OriginColor.PORTUGAL],
  [Country.SPAIN, OriginColor.SPAIN],
]);

export function clueText({ childId, clue, id }: OriginPerson): string {
  switch (clue) {
    case OriginClue.BAPTISM:
    case OriginClue.BIRTH:
      return ancestorOriginTexts.clue(clue);
    case OriginClue.CHILD:
      return ancestorOriginTexts.childClue(
        byGender(childId ?? id, ancestorOriginTexts.childWords),
        firstName(childId ?? id),
      );
    case OriginClue.NONE:
    case OriginClue.RESERVED:
      return ancestorOriginTexts.clue(clue);
  }
}

export function countryColor({ path }: OriginPlace): OriginColor {
  return countryColors.get(path.at(0) ?? '') ?? OriginColor.OTHER;
}

export function originArcs({
  countries,
  reserved,
  unknown,
}: AncestorOrigins): ReadonlyArray<OriginArc> {
  const slices = [
    countries.flatMap((country) =>
      partsOf(country).map((share) => ({ color: countryColor(country), share })),
    ),
    { color: OriginColor.UNKNOWN, share: unknown.share },
    { color: OriginColor.RESERVED, share: reserved.share },
  ]
    .flat()
    .filter(({ share }) => share > 0);
  let start = 0;
  return slices.map(({ color, share }) => {
    const length = share * CIRCLE_LENGTH;
    const gap =
      slices.length === 1 ? 0 : Math.min(LARGEST_GAP_IN_PERCENT, length / SMALL_SLICE_PART_COUNT);
    const arc = { color, length: length - gap, start };
    start += length;
    return arc;
  });
}

export function originLegend({
  countries,
  reserved,
  unknown,
}: AncestorOrigins): ReadonlyArray<OriginShare> {
  return [
    countries.map((country) => ({
      color: countryColor(country),
      name: country.name,
      share: country.share,
    })),
    { color: OriginColor.UNKNOWN, name: ancestorOriginTexts.unknown, share: unknown.share },
    { color: OriginColor.RESERVED, name: ancestorOriginTexts.reserved, share: reserved.share },
  ]
    .flat()
    .filter(({ share }) => share > 0);
}

function peopleIn({ people, places }: OriginPlace): ReadonlyArray<OriginPerson> {
  return [people, places.flatMap((place) => peopleIn(place))]
    .flat()
    .toSorted((one, other) => other.share - one.share);
}

export function peopleGroups(place: OriginPlace): ReadonlyArray<OriginGroup> {
  const { key, path, people, places } = place;
  const groups = places.map((inner) => ({
    people: peopleIn(inner),
    share: inner.share,
    title: inner.name,
  }));
  const isWhole = key === UNKNOWN_KEY || places.length === 0;
  const title = path.length === 0 ? '' : ancestorOriginTexts.unknownPart;
  return [groups, { people, share: totalShare(people), title: isWhole ? null : title }].flat();
}

export function placeName({ key, name }: OriginPlace): string {
  return key === UNKNOWN_KEY ? ancestorOriginTexts.unknown : name;
}

export function regionDetail({ places }: OriginPlace): string {
  const named = places.slice(0, NAMED_PLACES).map((place) => place.name);
  const moreCount = places.length - named.length;
  const details = [named, moreCount > 0 ? ancestorOriginTexts.morePlaces(moreCount) : []].flat();
  return details.join(', ').replace(', +', ' +');
}

function partsOf({ people, places }: OriginPlace): ReadonlyArray<number> {
  return [places.map(({ share }) => share), totalShare(people)].flat();
}

export type OriginArc = { color: OriginColor; length: number; start: number };

export type OriginGroup = {
  people: ReadonlyArray<OriginPerson>;
  share: number;
  title: string | null;
};

export type OriginShare = { color: OriginColor; name: string; share: number };
