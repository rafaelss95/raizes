import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { normalizedText } from '#source/client/family/names';
import { shortPlaceText } from '#source/client/texts/place-texts';

const SUGGESTION_COUNT = 20;
const knownPlaces = rememberedByFamily((): ReadonlyArray<KnownPlace> =>
  Object.values(family().places)
    .map(({ name, state }) => (state == null ? name : shortPlaceText(`${name}, ${state}, Brasil`)))
    .toSorted((one, other) => one.localeCompare(other, 'pt-BR'))
    .map((text) => ({ searched: normalizedText(text), text })),
);

export function placesLike(text: string): ReadonlyArray<string> {
  const wanted = normalizedText(text).trim();
  if (wanted.length === 0) {
    return [];
  }
  const found = knownPlaces().filter(({ searched }) => searched.includes(wanted));
  return [...new Set(found.map((place) => place.text))].slice(0, SUGGESTION_COUNT);
}

type KnownPlace = { searched: string; text: string };
