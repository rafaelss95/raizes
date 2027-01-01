import type { GenderWords } from '#source/client/family/relatives';

const PAIR = 2;
const twins: TwinWords = {
  many: { feminine: 'gêmeas', masculine: 'gêmeos', unknownSex: 'gêmeos' },
  one: { feminine: 'gêmea', masculine: 'gêmeo', unknownSex: 'gêmeo(a)' },
};
const triplets: TwinWords = {
  many: { feminine: 'trigêmeas', masculine: 'trigêmeos', unknownSex: 'trigêmeos' },
  one: { feminine: 'trigêmea', masculine: 'trigêmeo', unknownSex: 'trigêmeo(a)' },
};
const quadruplets: TwinWords = {
  many: { feminine: 'quadrigêmeas', masculine: 'quadrigêmeos', unknownSex: 'quadrigêmeos' },
  one: { feminine: 'quadrigêmea', masculine: 'quadrigêmeo', unknownSex: 'quadrigêmeo(a)' },
};
const quintuplets: TwinWords = {
  many: { feminine: 'quíntuplas', masculine: 'quíntuplos', unknownSex: 'quíntuplos' },
  one: { feminine: 'quíntupla', masculine: 'quíntuplo', unknownSex: 'quíntuplo(a)' },
};
const wordsFromPair = [twins, triplets, quadruplets, quintuplets];
const likeSibling: GenderWords = {
  feminine: 'como a irmã',
  masculine: 'como o irmão',
  unknownSex: 'como o irmão ou a irmã',
};
export const twinTexts = {
  likeSibling,
  likeTwin: (sibling: string, twin: string): string => `${sibling} ${twin}`,
  onCard: (kinship: string, twin: string): string => `${kinship} · ${twin}`,
  twinOf: (twin: string): string => `${twin} de`,
  wordsFor: (count: number): TwinWords => wordsFromPair[count - PAIR] ?? twins,
};

type TwinWords = { many: GenderWords; one: GenderWords };
