import type { WeakLevel } from '#source/client/family/link-level';
import { LinkLevel } from '#source/client/family/link-level';

export const levelTexts = {
  explain: 'O que isso quer dizer?',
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
  parentsOf: (name: string): string => `Pais de ${name}.`,
  siblingsOf: (name: string): string => `Irmãos de ${name}.`,
  weakest:
    'Se os pais têm níveis diferentes, a ficha diz o de cada um. No caminho até você, vale o mais fraco.',
};
