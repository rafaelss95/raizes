import type { Place } from '#source/client/family/family-types';

const SEPARATOR = ', ';

export function knownPlace(places: KnownPlaces, text: string): PlaceMatch | null {
  const parts = text.split(SEPARATOR);
  const matches = Object.entries(places).flatMap(([placeId, { name, state }]) => {
    if (state != null && !parts.includes(state)) {
      return [];
    }
    const exactIndex = parts.indexOf(name);
    const index =
      exactIndex === -1 ? parts.findIndex((part) => part.endsWith(` ${name}`)) : exactIndex;
    const detail = parts.slice(0, exactIndex === -1 ? index + 1 : index).join(SEPARATOR);
    return index === -1 ? [] : [{ detail, index, isExact: exactIndex !== -1, name, placeId }];
  });
  const [best = null] = matches.toSorted(
    (one, other) =>
      one.index - other.index ||
      Number(other.isExact) - Number(one.isExact) ||
      other.name.length - one.name.length,
  );
  return best == null ? null : { detail: best.detail, placeId: best.placeId };
}

type KnownPlaces = Readonly<Record<string, Place>>;

export type PlaceMatch = { detail: string; placeId: string };
