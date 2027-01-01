import type { GenderWords } from '#source/client/family/relatives';
import { Filiation } from '#source/client/family/document-record';
import { FiliationState } from '#source/client/family/filiation';
import { capitalized } from '#source/client/texts/joined-text';

const words = {
  [Filiation.ILLEGITIMATE]: {
    feminine: 'filha ilegítima',
    masculine: 'filho ilegítimo',
    unknownSex: 'filho(a) ilegítimo(a)',
  },
  [Filiation.LEGITIMATE]: {
    feminine: 'filha legítima',
    masculine: 'filho legítimo',
    unknownSex: 'filho(a) legítimo(a)',
  },
  [Filiation.NATURAL]: {
    feminine: 'filha natural',
    masculine: 'filho natural',
    unknownSex: 'filho(a) natural',
  },
} satisfies Record<Filiation, GenderWords>;
export const filiationTexts = {
  heading: 'Filiação',
  reasons: {
    [FiliationState.DISPUTED]:
      'Filho ilegítimo ou natural era o de pais que não eram casados. Se eles se casavam depois, passava a ser legítimo. Pode ser por isso que os papéis discordam.',
    [FiliationState.NATURAL]: 'Assim se chamava o filho de pais que não eram casados.',
  },
  spoken: {
    [FiliationState.DISPUTED]: 'filiação: os papéis discordam',
    [FiliationState.NATURAL]: 'filho de pais que não eram casados',
  },
  toldIn: (word: string, paper: string): string => `${capitalized(word)}, ${paper}`,
  words,
};
