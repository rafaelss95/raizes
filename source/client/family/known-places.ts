const SEPARATOR = ', ';
const readPlaces = new WeakMap<KnownPlaces, Map<string, ReadPlace>>();

export function knownPlace(places: KnownPlaces, text: string): PlaceMatch | null {
  const known = readPlaces.get(places) ?? new Map<string, ReadPlace>();
  readPlaces.set(places, known);
  const read = known.get(text) ?? { match: bestMatch(places, text) };
  known.set(text, read);
  return read.match;
}

function bestMatch(places: KnownPlaces, text: string): PlaceMatch | null {
  const parts = text.split(SEPARATOR);
  const matches = Object.entries(places).flatMap(([placeId, { area, name, state }]) => {
    if (state != null && !parts.includes(state)) {
      return [];
    }
    const exactIndex = parts.indexOf(name);
    const index =
      exactIndex === -1 ? parts.findIndex((part) => part.endsWith(` ${name}`)) : exactIndex;
    const detail = parts.slice(0, exactIndex === -1 ? index + 1 : index).join(SEPARATOR);
    const match = {
      detail,
      index,
      isArea: area != null,
      isExact: exactIndex !== -1,
      name,
      placeId,
    };
    return index === -1 ? [] : [match];
  });
  const [best = null] = matches.toSorted(
    (one, other) =>
      Number(one.isArea) - Number(other.isArea) ||
      Number(other.isExact) - Number(one.isExact) ||
      one.index - other.index ||
      other.name.length - one.name.length,
  );
  return best == null ? null : { detail: best.detail, placeId: best.placeId };
}

type KnownPlaces = Readonly<Record<string, NamedPlace>>;

type NamedPlace = { area?: string; name: string; state?: string };

export type PlaceMatch = { readonly detail: string; readonly placeId: string };

type ReadPlace = { match: PlaceMatch | null };
