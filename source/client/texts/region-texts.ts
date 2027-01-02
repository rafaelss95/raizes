import { stateNames } from '#source/client/texts/map-texts';
import { inStateText } from '#source/client/texts/state-texts';

const PREPOSITION_PATTERN = /^(?:de|do|em|no) /u;
const cityWords: Readonly<Record<string, string>> = {
  'de ': 'da cidade de ',
  'do ': 'da cidade do ',
  'em ': 'na cidade de ',
  'no ': 'na cidade do ',
};
const countries = Object.entries({
  Alemanha: { inText: 'na Alemanha', name: 'Alemanha' },
  Argentina: { inText: 'na Argentina', name: 'Argentina' },
  Espanha: { inText: 'na Espanha', name: 'Espanha' },
  França: { inText: 'na França', name: 'França' },
  Itália: { inText: 'na Itália', name: 'Itália' },
  Portugal: { inText: 'em Portugal', name: 'Portugal' },
});
const states = [...stateNames].map(
  ([code, name]) => [code, { inText: inStateText(name), name }] as const,
);
const regions: ReadonlyMap<string, Region> = new Map([countries, states].flat());

export function cityText(text: string, name: string, region: string): string {
  return regions.get(region)?.name === name
    ? text.replace(PREPOSITION_PATTERN, (preposition) => cityWords[preposition] ?? preposition)
    : text;
}

export function placeText(text: string, region: string): string {
  if (region.length === 0) {
    return text;
  }
  const { inText } = regions.get(region) ?? {};
  return inText == null ? `${text} (${region})` : `${text}, ${inText},`;
}

type Region = { inText: string; name: string };
