const CROSS = '†';
export const cardCopy = {
  birth: (date: string): string => `n. ${date}`,
  birthPrefix: /^n\. /u,
  cross: CROSS,
  death: (year: string): string => `${CROSS} ${year}`,
  deceasedWithBirth: (year: string): string => `${CROSS} n. ${year}`,
  deceasedWithoutDate: `${CROSS} Sem data`,
  juniorSuffix: 'Filho',
  lifespan: (birthYear: string, deathYear: string): string => `${birthYear} – ${deathYear}`,
  shortDeceasedWithoutDate: `${CROSS} sem data`,
  shortLifespan: (birthYear: string, deathYear: string): string => `${birthYear}–${deathYear}`,
  shortWithoutDate: 'sem data',
  toConfirm: ' (a confirmar)',
  withoutDate: 'Sem data',
};
export const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);
