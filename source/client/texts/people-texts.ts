import { countedText } from '@rafaelss95/toolkit/counted-text';
import { LifeState, MissingPart } from '#source/client/people/people-filter';

export const peopleTexts = {
  branches: 'Ramo',
  empty: 'Ninguém com estes filtros',
  emptyHint: 'Tente outro nome ou tire um dos filtros.',
  kin: 'Parentesco',
  levels: 'Confirmação',
  lives: 'Situação',
  missing: 'O que falta',
  names: 'Nome',
};
export const lifeTexts = {
  [LifeState.DECEASED]: 'Falecidos',
  [LifeState.LIVING]: 'Vivos',
} satisfies Record<LifeState, string>;
export const missingTexts = {
  [MissingPart.DATE]: 'Sem data',
  [MissingPart.DOCUMENT]: 'Sem documento',
  [MissingPart.PHOTO]: 'Sem foto',
  [MissingPart.WHOLE]: 'Não falta nada',
} satisfies Record<MissingPart, string>;

export function peopleCountText(count: number): string {
  return count === 0 ? 'Nenhuma pessoa' : countedText(count, 'pessoa', 'pessoas');
}
