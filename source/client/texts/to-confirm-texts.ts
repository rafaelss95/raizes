import { LifeFact } from '#source/client/family/family-types';
import { capitalized, listedText } from '#source/client/texts/stories-texts';

const BIRTHDAY_PATTERN = /^Aniversário\b/u;
const MAIDEN_PATTERN = /\bsolteira\b/iu;
export const toConfirmTexts = {
  date: {
    [LifeFact.BIRTH]: 'data de nascimento',
    [LifeFact.DEATH]: 'data do óbito',
    [LifeFact.MARRIAGE]: 'data do casamento',
  },
  exactDate: {
    [LifeFact.BIRTH]: 'data exata de nascimento',
    [LifeFact.DEATH]: 'data exata do óbito',
    [LifeFact.MARRIAGE]: 'data exata do casamento',
  },
  fact: {
    [LifeFact.BAPTISM]: 'batismo',
    [LifeFact.BIRTH]: 'nascimento',
    [LifeFact.BURIAL]: 'sepultamento',
    [LifeFact.DEATH]: 'óbito',
    [LifeFact.LATER_MARRIAGE]: 'segundo casamento',
    [LifeFact.MARRIAGE]: 'casamento',
  },
  fullName: 'nome completo',
  heading: 'A confirmar',
  isBirthday: (text: string): boolean => BIRTHDAY_PATTERN.test(text),
  maidenName: 'nome de solteira',
  placeOf: (fact: string): string => `lugar do ${fact}`,
  tellsMaidenName: (note: string): boolean => MAIDEN_PATTERN.test(note),
  yearOfBirth: 'ano de nascimento',
};

export function likelyText(names: ReadonlyArray<string>, reason: string | null): string {
  const text = `Provável: ${listedText(names)}.`;
  return reason == null ? text : `${text} ${reason}`;
}

export function missingDataText(names: ReadonlyArray<string>): string {
  return `${capitalized(listedText(names))}.`;
}

export function unprovenDataText(names: ReadonlyArray<string>): string {
  return `Sem documento: ${listedText(names)}.`;
}
