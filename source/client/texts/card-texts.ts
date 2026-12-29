export const cardCopy = {
  birth: (date: string): string => `n. ${date}`,
  birthPrefix: /^n\. /u,
  death: (year: string): string => `† ${year}`,
  deceasedWithBirth: (year: string): string => `† n. ${year}`,
  deceasedWithoutDate: '† Sem data',
  juniorSuffix: 'Filho',
  lifespan: (birthYear: string, deathYear: string): string => `${birthYear} – ${deathYear}`,
  shortDeceasedWithoutDate: '† sem data',
  shortLifespan: (birthYear: string, deathYear: string): string => `${birthYear}–${deathYear}`,
  shortWithoutDate: 'sem data',
  toConfirm: ' (a confirmar)',
  withoutDate: 'Sem data',
};
export const nameParticles = new Set(['da', 'das', 'de', 'do', 'dos']);
