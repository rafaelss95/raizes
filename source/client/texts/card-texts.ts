import type { GenderWords } from '#source/client/family/relatives';
import { YearKind } from '#source/client/family/year-kind';

const CROSS = '†';
const yearWords: Readonly<Record<YearKind, GenderWords>> = {
  [YearKind.BAPTIZED]: { feminine: 'Batizada', masculine: 'Batizado', neutral: 'Batismo' },
  [YearKind.CITED]: { feminine: 'Citada', masculine: 'Citado', neutral: 'Citação' },
  [YearKind.MARRIED]: { feminine: 'Casou', masculine: 'Casou', neutral: 'Casou' },
};
const shortYearWords: Readonly<Record<YearKind, string>> = {
  [YearKind.BAPTIZED]: 'bat.',
  [YearKind.CITED]: 'cit.',
  [YearKind.MARRIED]: 'cas.',
};
export const cardCopy = {
  birth: (date: string): string => `n. ${date}`,
  birthPrefix: /^n\. /u,
  cross: CROSS,
  death: (year: string): string => `${CROSS} ${year}`,
  deceasedWithBirth: (year: string): string => `${CROSS} n. ${year}`,
  deceasedWithYear: (known: string): string => `${CROSS} ${known}`,
  deceasedWithoutDate: `${CROSS} Sem data`,
  juniorSuffix: 'Filho',
  knownYear: (word: string, year: string): string => `${word} em ${year}`,
  lifespan: (birthYear: string, deathYear: string): string => `${birthYear} – ${deathYear}`,
  shortDeceasedWithoutDate: `${CROSS} sem data`,
  shortKnownYear: (kind: YearKind, year: string): string =>
    `${CROSS} ${shortYearWords[kind]} ${year}`,
  shortLifespan: (birthYear: string, deathYear: string): string => `${birthYear}–${deathYear}`,
  shortWithoutDate: 'sem data',
  toConfirm: ' (a confirmar)',
  withoutDate: 'Sem data',
  yearWords,
};
export const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);
