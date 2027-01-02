import type { WeakLevel } from '#source/client/family/link-level';
import { LinkLevel } from '#source/client/family/link-level';

export const levelTexts = {
  certainty: {
    [LinkLevel.DOCUMENT]: 'Temos a prova: um papel da época, ou um parente que conheceu a pessoa.',
    [LinkLevel.PROBABLE]: 'É o que os indícios mostram até agora. Ainda pode mudar.',
    [LinkLevel.VERY_PROBABLE]: 'Quase certo. Falta pouco, como ver o papel original.',
  } satisfies Record<TableLevel, string>,
  evidence: [
    {
      level: LinkLevel.DOCUMENT,
      text: 'Vimos o papel que diz quem são os pais, como o registro de batismo.',
    },
    { level: LinkLevel.DOCUMENT, text: 'Um parente conheceu a pessoa e confirma.' },
    {
      level: LinkLevel.VERY_PROBABLE,
      text: 'Um papel diz quem são os pais, mas só lemos uma cópia, um resumo ou o índice dele.',
    },
    {
      level: LinkLevel.VERY_PROBABLE,
      text: 'Vimos um papel com o nome do pai ou da mãe, e outras duas coisas combinam, como a paróquia e o padrinho.',
    },
    {
      level: LinkLevel.PROBABLE,
      text: 'Papéis da época apontam para os pais, sem dizer com todas as letras.',
    },
    { level: LinkLevel.PROBABLE, text: 'Só um livro ou um estudo mais novo afirma.' },
    { level: null, text: 'Só o nome é igual.' },
  ] satisfies ReadonlyArray<Evidence>,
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

type Evidence = { level: TableLevel | null; text: string };

export type TableLevel = Exclude<LinkLevel, LinkLevel.FAMILY>;
