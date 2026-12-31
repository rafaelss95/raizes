import { countedText } from '@rafaelss95/toolkit/counted-text';
import { LifeState, MissingPart } from '#source/client/people/people-filter';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export const peopleTexts = {
  branches: 'Ramo',
  empty: 'Ninguém com estes filtros',
  emptyHint: 'Tente outro nome ou tire um dos filtros.',
  everyBranch: 'Todos os ramos',
  everyLevel: confidenceTexts.filter,
  everyLife: 'Vivos e falecidos',
  levels: 'Confirmação',
  life: 'Vivos ou falecidos',
  missing: 'O que falta',
  nothingMissing: 'O que falta',
};
export const lifeTexts = {
  [LifeState.DECEASED]: 'Falecidos',
  [LifeState.LIVING]: 'Vivos',
} satisfies Record<LifeState, string>;
export const missingTexts = {
  [MissingPart.DATE]: 'Sem data',
  [MissingPart.DOCUMENT]: 'Sem documento',
  [MissingPart.PHOTO]: 'Sem foto',
} satisfies Record<MissingPart, string>;

export function peopleCountText(count: number): string {
  return count === 0 ? 'Nenhuma pessoa' : countedText(count, 'pessoa', 'pessoas');
}
