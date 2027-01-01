import { LifeFact } from '#source/client/family/family-types';

export enum GapStatus {
  LIKELY = 'likely',
  MISSING = 'missing',
  UNPROVEN = 'unproven',
}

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
  statuses: {
    [GapStatus.LIKELY]: 'Falta ter certeza',
    [GapStatus.MISSING]: 'Ainda não sabemos',
    [GapStatus.UNPROVEN]: 'Falta o documento',
  },
  tellsMaidenName: (note: string): boolean => MAIDEN_PATTERN.test(note),
  yearOfBirth: 'ano de nascimento',
};
