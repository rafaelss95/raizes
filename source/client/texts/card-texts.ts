import type { GenderWords } from '#source/client/family/relatives';

const CROSS = '†';
const citedWords: GenderWords = { feminine: 'Citada', masculine: 'Citado', neutral: 'Citação' };
const full: CardForm = {
  citation: (word, year) => `${CROSS} ${citedIn(word, year)}`,
  deceasedWithoutDate: `${CROSS} Sem data`,
  lifespan: (birthYear, deathYear) => `${birthYear} – ${CROSS} ${deathYear}`,
  withoutDate: 'Sem data',
};
const short: CardForm = {
  citation: (_word, year) => `${CROSS} cit. ${year}`,
  deceasedWithoutDate: `${CROSS} sem data`,
  lifespan: (birthYear, deathYear) => `${birthYear}–${CROSS}${deathYear}`,
  withoutDate: 'sem data',
};
export const cardCopy = {
  birth: (date: string): string => `n. ${date}`,
  birthPrefix: /^n\. /u,
  citedIn,
  citedWords,
  cross: CROSS,
  full,
  juniorSuffix: 'Filho',
  short,
  toConfirm: ' (a confirmar)',
  unknownYear: '?',
};
export const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);

function citedIn(word: string, year: string): string {
  return `${word} em ${year}`;
}

export type CardForm = {
  citation: (word: string, year: string) => string;
  deceasedWithoutDate: string;
  lifespan: (birthYear: string, deathYear: string) => string;
  withoutDate: string;
};
