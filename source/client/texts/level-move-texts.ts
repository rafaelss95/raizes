import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import { FamilySide, ScaleLevel } from '#source/client/family/family-types';
import { LevelMove } from '#source/client/family/level-moves';
import { LinkLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

const SHOWN_NAME_COUNT = 2;
const dayFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});
const shortDayFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const scaleNames = {
  [ScaleLevel.CONFIRMED]: 'Confirmado',
  [ScaleLevel.PROBABLE]: confidenceTexts.levels[LinkLevel.PROBABLE],
  [ScaleLevel.VERY_PROBABLE]: confidenceTexts.levels[LinkLevel.VERY_PROBABLE],
} satisfies Record<ScaleLevel, string>;
const sideNames = { [FamilySide.FATHER]: 'Pai', [FamilySide.MOTHER]: 'Mãe' } satisfies Record<
  FamilySide,
  string
>;
export const levelMoveTexts = {
  empty: 'Nenhum nível mudou ainda.',
  emptyHint: 'Quando um parentesco subir ou descer de nível, ele aparece aqui.',
  heading: 'Nível',
  moves: { [LevelMove.DOWN]: 'Desceu', [LevelMove.UP]: 'Subiu' } satisfies Record<
    LevelMove,
    string
  >,
  see: 'Ver o que mudou de nível',
};

export function levelDayText(createdAt: string): string {
  const moment = instantOrNull(createdAt);
  return moment == null ? '' : dayFormat.format(moment);
}

export function levelMoveText(move: LevelMove, createdAt: string): string {
  const moment = instantOrNull(createdAt);
  const day = moment == null ? '' : ` em ${shortDayFormat.format(moment)}`;
  return `${levelMoveTexts.moves[move]}${day}`;
}

export function levelsMovedText(risenCount: number, fallenCount: number): string {
  const count = risenCount + fallenCount;
  const links = `${String(count)} ${count === 1 ? 'parentesco' : 'parentescos'}`;
  const verbs = count === 1 ? ['subiu', 'desceu'] : ['subiram', 'desceram'];
  const [risen = '', fallen = ''] = verbs;
  if (risenCount > 0 && fallenCount > 0) {
    return `${links} mudaram de nível`;
  }
  return `${links} ${risenCount > 0 ? risen : fallen} de nível`;
}

export function movedNamesText(names: ReadonlyArray<string>): string {
  const hidden = names.length - SHOWN_NAME_COUNT;
  return hidden > 1
    ? `${names.slice(0, SHOWN_NAME_COUNT).join(', ')} e mais ${String(hidden)}`
    : listedText(names);
}

export function movedOneText(name: string, moves: ReadonlySet<LevelMove>): string {
  const [move] = moves;
  const verb = move == null || moves.size > 1 ? 'mudou' : levelMoveTexts.moves[move].toLowerCase();
  return `O parentesco de ${name} ${verb} de nível`;
}

export function movedSidesText(sides: ReadonlyArray<FamilySide>): string {
  return sides.length > 1
    ? `${sideNames[FamilySide.FATHER]} e ${sideNames[FamilySide.MOTHER].toLowerCase()}`
    : sides.map((side) => sideNames[side]).join('');
}

export function movedStepText(before: ScaleLevel, after: ScaleLevel): string {
  return `de ${scaleNames[before]} para ${scaleNames[after]}`;
}

export function risenAndFallenText(risenCount: number, fallenCount: number): string {
  return `${String(risenCount)} ${risenCount === 1 ? 'subiu' : 'subiram'} e ${String(fallenCount)} ${fallenCount === 1 ? 'desceu' : 'desceram'}`;
}
