import type { Place } from '#source/client/family/family-types';
import {
  DocumentState,
  LifeState,
  NewsState,
  TraitKind,
  UnknownTrait,
} from '#source/client/family/person-traits';
import { stateNames } from '#source/client/texts/map-texts';

export const traitLabels = {
  [TraitKind.DOCUMENTS]: 'Documentos',
  [TraitKind.ERAS]: 'Época',
  [TraitKind.LIVES]: 'Situação',
  [TraitKind.NEWS]: 'Novidade',
  [TraitKind.PLACES]: 'Lugar',
  [TraitKind.SURNAMES]: 'Sobrenome',
} satisfies Record<TraitKind, string>;
export const traitNames = {
  deceased: 'Falecidos',
  documented: 'Com documento',
  living: 'Vivos',
  new: 'Novos',
  seen: 'Já vistos',
  undated: 'Sem data',
  undocumented: 'Sem documento',
  unnamed: 'Sem sobrenome',
  unplaced: 'Sem lugar',
} as const;
const fixedTexts = new Map<string, string>([
  [DocumentState.WITH, traitNames.documented],
  [DocumentState.WITHOUT, traitNames.undocumented],
  [LifeState.DECEASED, traitNames.deceased],
  [LifeState.LIVING, traitNames.living],
  [NewsState.NEW, traitNames.new],
  [NewsState.SEEN, traitNames.seen],
  [UnknownTrait.DATE, traitNames.undated],
  [UnknownTrait.PLACE, traitNames.unplaced],
  [UnknownTrait.SURNAME, traitNames.unnamed],
]);
const textsByKind = {
  [TraitKind.DOCUMENTS]: (value): string => value,
  [TraitKind.ERAS]: (value): string => `Século ${value}`,
  [TraitKind.LIVES]: (value): string => value,
  [TraitKind.NEWS]: (value): string => value,
  [TraitKind.PLACES]: placeText,
  [TraitKind.SURNAMES]: (value): string => value,
} satisfies Record<TraitKind, (value: string, places: FamilyPlaces) => string>;

export function traitText(kind: TraitKind, value: string, places: FamilyPlaces): string {
  return fixedTexts.get(value) ?? textsByKind[kind](value, places);
}

function placeText(value: string, places: FamilyPlaces): string {
  const place = places[value];
  if (place == null) {
    return `${stateNames.get(value) ?? value} (estado)`;
  }
  const area = place.state ?? places[place.insideOf ?? '']?.name;
  return [place.name, area ?? []].flat().join(', ');
}

type FamilyPlaces = Readonly<Record<string, Place>>;
