import { capitalized } from '#source/client/texts/joined-text';

const LAST_FAMILIAR_DEGREE = 10;
const PLURAL_ENDING = 'ºs';

export function coupleKinship(first: Kinship, second: Kinship): Kinship | null {
  const { degree, plural, word } = first;
  const isCouple = plural === second.plural && degree === second.degree && word !== second.word;
  return plural == null || !isCouple ? null : { ...first, ending: PLURAL_ENDING, word: plural };
}

export function kinshipInSentence(kinship: Kinship): string {
  const { degree, word } = kinship;
  return degree == null || degree <= LAST_FAMILIAR_DEGREE ? word : numberedKinship(kinship);
}

export function kinshipTitle(kinship: Kinship): string {
  return capitalized(numberedKinship(kinship));
}

export function numberedKinship({ degree, ending, word }: Kinship): string {
  return degree == null ? word : `${word} (${degree}${ending})`;
}

export function plainKinship(word: string): Kinship {
  return { degree: null, ending: '', plural: null, word };
}

export type Kinship = {
  degree: number | null;
  ending: string;
  plural: string | null;
  word: string;
};
