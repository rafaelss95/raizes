import { FamilySide } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { ancestorWords } from '#source/client/texts/generation-words';
import { listedText } from '#source/client/texts/joined-text';
import { kinshipInSentence } from '#source/client/texts/kinship-words';
import { viewCopy } from '#source/client/texts/view-texts';

const COMPLETE_PERCENT = 100;
const HIGHEST_PARTIAL_PERCENT = 99;
const LOWEST_PERCENT = 1;
const sideWords = {
  [FamilySide.FATHER]: 'lado do pai',
  [FamilySide.MOTHER]: 'lado da mãe',
} satisfies Record<FamilySide, string>;
const unknownParentTexts = {
  [FamilySide.FATHER]: 'Falta descobrir quem era o pai',
  [FamilySide.MOTHER]: 'Falta descobrir quem era a mãe',
} satisfies Record<FamilySide, string>;
export const progressTexts = {
  complete: (distance: number): string =>
    distance === 0
      ? 'Ainda falta comprovar os pais'
      : `Tudo comprovado até os ${generationWord(distance)}`,
  completeAmongDeceased: (distance: number): string =>
    `Entre os falecidos, tudo comprovado até os ${generationWord(distance)}`,
  completeSides: (father: number, mother: number): string =>
    father === mother
      ? ''
      : `Do ${sideWords[FamilySide.FATHER]}, ${reachText(father)}. Do ${sideWords[FamilySide.MOTHER]}, ${reachText(mother)}.`,
  counted: (count: number, total: number): string => `${count} de ${total}`,
  dependents: (count: number): string =>
    `${count} ${count === 1 ? 'antepassado depende' : 'antepassados dependem'} desta prova`,
  document: confidenceTexts.shortLevels[LinkLevel.DOCUMENT],
  explanation: (name: string | null): string =>
    `Comprovado é quem tem documento em cada parentesco do caminho até ${name ?? 'você'}. O total conta todos os lugares da geração, mesmo os que ainda não têm nome.`,
  family: confidenceTexts.shortLevels[LinkLevel.FAMILY],
  generation: (distance: number): string => viewCopy.elderGeneration(distance).link,
  legend: 'Cores das barras',
  percent: (count: number, total: number): string => {
    const percent = percentOf(count, total);
    return count > 0 && percent === 0 ? `menos de ${LOWEST_PERCENT}%` : `${percent}%`;
  },
  probable: confidenceTexts.shortLevels[LinkLevel.PROBABLE],
  repeated: 'Quem aparece em duas linhas, por casamento entre parentes, conta nas duas.',
  reserved: 'Pessoas vivas, reservado',
  reservedCount: 'Reservado',
  shortPercent: (count: number, total: number): string => {
    const percent = percentOf(count, total);
    return count > 0 && percent === 0 ? `<${LOWEST_PERCENT}%` : `${percent}%`;
  },
  sideShort: { [FamilySide.FATHER]: 'Pai', [FamilySide.MOTHER]: 'Mãe' },
  sides: sideWords,
  startPerson: 'Você',
  stops: 'Onde cada linha para',
  stopsAt: (distance: number): string =>
    distance === 0 ? 'No começo' : `Nos ${generationWord(distance)}`,
  stopsHint: 'Do mais perto para o mais longe. Toque para ver o que falta e onde procurar.',
  unknown: 'Ainda sem nome',
  unknownParent: unknownParentTexts,
  unknownParents: 'Falta descobrir quem eram os pais',
  unproven: (childWord: string, parents: ReadonlyArray<string>): string =>
    `Falta provar que é ${childWord} de ${listedText(parents)}`,
  unprovenCount: (count: number): string => `${count} sem prova`,
  veryProbable: confidenceTexts.shortLevels[LinkLevel.VERY_PROBABLE],
};

function generationWord(distance: number): string {
  return kinshipInSentence(ancestorWords(distance).plural);
}

function percentOf(count: number, total: number): number {
  const percent = Math.round((count / total) * COMPLETE_PERCENT);
  return count < total ? Math.min(percent, HIGHEST_PARTIAL_PERCENT) : percent;
}

function reachText(distance: number): string {
  return distance === 0 ? 'falta desde o começo' : `até os ${generationWord(distance)}`;
}
