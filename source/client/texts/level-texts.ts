import type { WeakLevel } from '#source/client/family/link-level';
import { LinkLevel } from '#source/client/family/link-level';

export const levelTexts = {
  certainty: {
    [LinkLevel.DOCUMENT]: 'Temos a prova',
    [LinkLevel.PROBABLE]: 'Há indícios, pode mudar',
    [LinkLevel.VERY_PROBABLE]: 'Quase certo, falta pouco',
  } satisfies Record<TableLevel, string>,
  evidences: {
    [LinkLevel.DOCUMENT]: [
      'Vimos o papel que diz quem são os pais.',
      'Um parente conheceu a pessoa e confirma.',
    ],
    [LinkLevel.PROBABLE]: [
      'Papéis da época dão a entender quem são os pais.',
      'Só um livro ou estudo afirma.',
    ],
    [LinkLevel.VERY_PROBABLE]: [
      'Lemos só uma cópia, um resumo ou o índice do papel.',
      'O papel traz o nome do pai ou da mãe, e mais duas coisas combinam.',
    ],
  } satisfies Record<TableLevel, ReadonlyArray<string>>,
  intro:
    'Cada parentesco tem um nível, pelo tipo de prova que já temos. Ele sobe quando entra uma prova nova.',
  legend: {
    [LinkLevel.PROBABLE]: 'Provável: um livro ou outros papéis indicam',
    [LinkLevel.VERY_PROBABLE]:
      'Muito provável: lemos uma cópia do papel, ou ele combina em vários pontos',
  } satisfies Record<WeakLevel, string>,
  meanings: {
    [LinkLevel.DOCUMENT]: 'Vimos o papel que diz quem são os pais.',
    [LinkLevel.FAMILY]: 'Um parente conheceu a pessoa e confirma.',
    [LinkLevel.PROBABLE]:
      'Um livro afirma, ou papéis da época apontam para os pais sem dizer com todas as letras.',
    [LinkLevel.VERY_PROBABLE]:
      'Um papel da época diz quem são os pais, mas só lemos uma cópia, um resumo ou o índice dele. Ou vimos o papel, e, além do nome do pai ou da mãe, outras duas coisas combinam, como a paróquia e o padrinho.',
  } satisfies Record<LinkLevel, string>,
  missing: (missing: string): string => `Falta ${missing}`,
  names: {
    [LinkLevel.DOCUMENT]: 'Confirmado',
    [LinkLevel.PROBABLE]: 'Provável',
    [LinkLevel.VERY_PROBABLE]: 'Muito provável',
  } satisfies Record<TableLevel, string>,
  parentsOf: (name: string): string => `Pais de ${name}.`,
  siblingsOf: (name: string): string => `Irmãos de ${name}.`,
  title: 'Níveis de confirmação',
  weakest:
    'Se os pais têm níveis diferentes, a ficha diz o de cada um. No caminho até você, vale o mais fraco.',
};

export type TableLevel = Exclude<LinkLevel, LinkLevel.FAMILY>;
