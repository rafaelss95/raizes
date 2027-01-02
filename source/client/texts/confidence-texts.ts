import type { WeakLevel } from '#source/client/family/link-level';
import type { GenderWords } from '#source/client/family/relatives';
import { FamilySide } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';

const DOUBT_PATTERN = /^(?<reason>.*?)(?:\s*\bFalta:? (?<missing>.+))?$/su;
const END_PATTERN = /[.!?]$/u;
const MISSING_PATTERN = /(?:^|\s)Falta\s\S/u;
const PARENTS_NOTE_PATTERN = /^Os pais\b/u;
const REPEATED_LEVEL_PATTERN =
  /^(?:Os pais(?: del[ae])? são (?:muito prováveis|prováveis)|O parentesco com [^.]+ é (?:muito provável|provável))\. /u;
const SIBLING_NOTE_PATTERN = /^O parentesco com\b/u;
const childOf: GenderWords = { feminine: 'filha', masculine: 'filho', unknownSex: 'filho(a)' };
const parentWords = {
  [FamilySide.FATHER]: { link: 'parentesco com o pai', name: 'Pai' },
  [FamilySide.MOTHER]: { link: 'parentesco com a mãe', name: 'Mãe' },
} satisfies Record<FamilySide, ParentWords>;
export const confidenceTexts = {
  bookDoubt: { missing: 'um registro da época.', reason: 'Só um livro de genealogia conta.' },
  childOf,
  doubtIn: (note: string): Doubt => {
    const text = note.replace(REPEATED_LEVEL_PATTERN, '');
    const { missing = '', reason = text } = DOUBT_PATTERN.exec(text)?.groups ?? {};
    return { missing, reason };
  },
  doubtNote: ({ missing, reason }: Doubt): string =>
    [
      'Os pais são prováveis.',
      asSentence(reason),
      missing.length === 0 ? [] : `Falta ${asSentence(missing)}`,
    ]
      .flat()
      .join(' '),
  filter: 'Confirmação',
  guestPath: 'Só conta os elos entre pessoas falecidas.',
  heading: 'Parentesco',
  indexedDoubt: {
    missing: 'ver a imagem do registro original.',
    reason: 'Só lemos o índice, que pode ter erro de leitura.',
  },
  isAboutParents: (note: string): boolean => PARENTS_NOTE_PATTERN.test(note),
  isAboutSiblings: (note: string): boolean => SIBLING_NOTE_PATTERN.test(note),
  levels: {
    [LinkLevel.DOCUMENT]: 'Confirmado por documento',
    [LinkLevel.FAMILY]: 'Confirmado pela família',
    [LinkLevel.PROBABLE]: 'Provável',
    [LinkLevel.VERY_PROBABLE]: 'Muito provável',
  },
  linkBetween: (child: string, word: string, parent: string): string =>
    `${child}, ${word} de ${parent}`,
  missing: 'Falta',
  otherDegrees: (words: string, count: number): string =>
    count === 1
      ? `Também é ${words}, por outro caminho. Na árvore, fica na geração mais antiga.`
      : `Também é ${words}, por outros caminhos. Na árvore, fica na geração mais antiga.`,
  parentLevel: (side: FamilySide, level: string): string =>
    `${parentWords[side].name}: ${level.toLowerCase()}`,
  parentage: (level: string): string => `parentesco: ${level.toLowerCase()}`,
  parentageOf: (side: FamilySide, level: string): string =>
    `${parentWords[side].link}: ${level.toLowerCase()}`,
  parents: 'Pais',
  parentsLevels: {
    [LinkLevel.PROBABLE]: 'Pais prováveis',
    [LinkLevel.VERY_PROBABLE]: 'Pais muito prováveis',
  } satisfies Record<WeakLevel, string>,
  shortLevels: {
    [LinkLevel.DOCUMENT]: 'Por documento',
    [LinkLevel.FAMILY]: 'Pela família',
    [LinkLevel.PROBABLE]: 'Provável',
    [LinkLevel.VERY_PROBABLE]: 'Muito provável',
  },
  siblingLevel: (names: string, level: string): string => `Com ${names}: ${level.toLowerCase()}`,
  siblings: 'Irmãos',
  tellsWhatIsMissing: (note: string): boolean => MISSING_PATTERN.test(note),
  unexplainedDoubt: { missing: '', reason: 'Há indícios, mas nenhum papel fecha a prova.' },
  unlink: 'Descartar parentesco',
  weakLink: (level: string, reason: string | null): string =>
    reason == null ? level : `${level}: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`,
  weakWay: 'O caminho passa por:',
  why: 'Por quê',
};

function asSentence(text: string): string {
  return END_PATTERN.test(text) ? text : `${text}.`;
}

export type Doubt = { missing: string; reason: string };

type ParentWords = { link: string; name: string };
