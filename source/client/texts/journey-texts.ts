import { countForm, countedText } from '@rafaelss95/toolkit/counted-text';

export enum OriginVerb {
  CAME = 'came',
  IS = 'is',
  WAS = 'was',
}
export const journeyTexts = {
  ocean: 'Oceano Atlântico',
  skip: 'Pular',
  suggest: 'Sugerir informação',
  watchAgain: 'Ver de novo',
  you: 'você',
};

export function birthplaceSentence(name: string, inText: string, year: string | null): string {
  return `${name} nasceu ${inText}${yearText(year)}.`;
}

export function capitalizedText(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function distanceEndingTitle(distance: string | null, who: string): string {
  return distance == null ? `A viagem até ${who}` : `Mais de ${distance} quilômetros até ${who}`;
}

export function distanceText(kilometerCount: number, thousandCount: number): string {
  return thousandCount > 1 ? `${String(thousandCount)} mil` : String(kilometerCount);
}

export function familyOriginText(name: string, places: ReadonlyArray<string>): string {
  return `a família de ${name} era ${joinedText(places)}`;
}

export function homeSentence(name: string, inText: string): string {
  return `${name} mora ${inText}.`;
}

export function joinedText(names: ReadonlyArray<string>): string {
  const last = names.at(-1) ?? '';
  return names.length <= 1 ? last : `${names.slice(0, -1).join(', ')} e ${last}`;
}

export function joinedPlacesText(place: string, others: ReadonlyArray<string>): string {
  return others.length === 0 ? place : `${place} e ${joinedText(others)}`;
}

export function meetingOriginsText(origins: ReadonlyArray<string>): string {
  return joinedText(origins).replace(' e ', ', e ');
}

export function meetingPlaceText(inText: string, year: string | null): string {
  return ` Eles se conheceram ${inText}${yearText(year)}.`;
}

export function meetingSentence({ child, origins, place }: MeetingWords): string {
  return `${capitalizedText(origins)}.${place} Do encontro dos dois nasceu ${child}.`;
}

export function meetingTitle(father: string, mother: string): string {
  return `Quando ${father} encontrou ${mother}`;
}

export function ownMeetingTitle(): string {
  return 'Quando seu pai encontrou sua mãe';
}

export function originText(names: ReadonlyArray<string>, verb: OriginVerb, place: string): string {
  return `${joinedText(names)} ${originVerb(names.length, verb)} ${place}`;
}

export function partialEndingSentence(who: string): string {
  return `Falta contar onde ${who} nasceu. ${touchInvitation()}`;
}

export function partialEndingTitle(place: PlaceWords): string {
  return `Por enquanto, a viagem chega ${place.toText ?? `a ${place.name}`}`;
}

export function placeAndStateText(name: string, state: string | null): string {
  return state == null ? name : `${name}, ${state}`;
}

export function placeGroupText(name: string, hasNeighbors: boolean): string {
  return hasNeighbors ? `${name} e região` : name;
}

export function summarySentence(placeCount: number, generationCount: number): string {
  const places = countedText(placeCount, 'lugar', 'lugares');
  const generations = countedText(generationCount, 'geração', 'gerações');
  return `${places} e ${generations}. ${touchInvitation()}`;
}

export function unknownEndingSentence(): string {
  return 'Se você souber de algum lugar por onde a família passou, conte e ele entra no mapa.';
}

export function unknownEndingTitle(name: string | null): string {
  return `Ainda não sabemos de onde veio ${name == null ? 'a sua família' : `a família de ${name}`}`;
}

export function unknownOriginText(name: string, isDeceased: boolean): string {
  return `ainda não sabemos de onde ${isDeceased ? 'era' : 'é'} ${name}`;
}

export function viewerHomeSentence(inText: string): string {
  return `E você está ${inText}.`;
}

function originVerb(count: number, verb: OriginVerb): string {
  switch (verb) {
    case OriginVerb.CAME:
      return countForm(count, 'veio', 'vieram');
    case OriginVerb.IS:
      return countForm(count, 'é', 'são');
    case OriginVerb.WAS:
      return countForm(count, 'era', 'eram');
  }
}

function touchInvitation(): string {
  return 'Toque em um lugar para ver quem passou por ele.';
}

function yearText(year: string | null): string {
  return year == null ? '' : `, em ${year}`;
}

export type MeetingWords = { child: string; origins: string; place: string };

type PlaceWords = { name: string; toText?: string };
