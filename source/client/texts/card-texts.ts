import type { GenderWords } from '#source/client/family/relatives';

const CROSS = '†';
const citedWords: GenderWords = { feminine: 'Citada', masculine: 'Citado', unknownSex: 'Citação' };
const full: CardForm = {
  citation: (word, year) => `${CROSS} ${citedIn(word, year)}`,
  deathOnly: (deathYear) => `${CROSS} ${deathYear}`,
  deceasedWithoutDate: `${CROSS} Sem data`,
  lifespan: (birthYear, deathYear) => `${birthYear} – ${CROSS} ${deathYear}`.trimEnd(),
  living: (birthDate) => `${birthDate} –`,
  withoutDate: 'Sem data',
};
const YEAR_PATTERN = /^~?\d+$/u;
const short: CardForm = {
  citation: (_word, year) => `${CROSS} cit. ${year}`,
  deathOnly: (deathYear) => `${CROSS} ${deathYear}`,
  deceasedWithoutDate: `${CROSS} sem data`,
  lifespan: (birthYear, deathYear) =>
    `${birthYear}–${CROSS}${YEAR_PATTERN.test(deathYear) ? deathYear : ''}`,
  living: (birthDate) => `${birthDate}–`,
  withoutDate: 'sem data',
};
export const cardCopy = {
  birthPrefix: /^n\. /u,
  citedIn,
  citedWords,
  cross: CROSS,
  full,
  juniorSuffix: 'Filho',
  missingSurname: 'Sobrenome não consta',
  short,
  toConfirm: ' (a confirmar)',
};
export const awkwardInitials = new Set(['cu', 'fd', 'hh', 'ku', 'ss']);
export const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);

function citedIn(word: string, year: string): string {
  return `${word} em ${year}`;
}

export type CardForm = {
  citation: (word: string, year: string) => string;
  deathOnly: (deathYear: string) => string;
  deceasedWithoutDate: string;
  lifespan: (birthYear: string, deathYear: string) => string;
  living: (birthDate: string) => string;
  withoutDate: string;
};
