import type { GenderWords } from '#source/client/family/relatives';
import { FamilySide } from '#source/client/family/family-types';
import { LinkLevel } from '#source/client/family/link-level';

const DOUBT_PATTERN = /^(?<reason>.*?)(?:\s*\bFalta:? (?<missing>.+))?$/su;
const END_PATTERN = /[.!?]$/u;
const PARENTS_NOTE_PATTERN = /^Os pais\b/u;
const REPEATED_LEVEL_PATTERN =
  /^(?:Os pais(?: del[ae])? são prováveis|O parentesco com [^.]+ é provável)\. /u;
const SIBLING_NOTE_PATTERN = /^O parentesco com\b/u;
const childOf: GenderWords = { feminine: 'filha', masculine: 'filho', unknownSex: 'filho(a)' };
const parentWords = {
  [FamilySide.FATHER]: { link: 'parentesco com o pai', name: 'Pai' },
  [FamilySide.MOTHER]: { link: 'parentesco com a mãe', name: 'Mãe' },
} satisfies Record<FamilySide, ParentWords>;
const birthRecordKinds: ReadonlySet<string> = new Set(['Batismo', 'Nascimento']);
export const confidenceTexts = {
  birthSourcesOf: (name: string): ReadonlyArray<string> =>
    ['nascimento', 'batismo'].map((record) => `${record} de ${name}`.toLowerCase()),
  bookDoubt: { missing: 'um registro da época.', reason: 'Só um livro de genealogia conta.' },
  childOf,
  documentReason: 'Há documento que cita os pais',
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
  familyReason: 'Alguém da família conhece ou conheceu. Só falta o papel.',
  filter: 'Confirmação',
  guestPath: 'Só conta os elos entre pessoas falecidas.',
  heading: 'Parentesco',
  indexedDoubt: {
    missing: 'ver a imagem do registro original.',
    reason: 'Só lemos o índice, que pode ter erro de leitura.',
  },
  isAboutParents: (note: string): boolean => PARENTS_NOTE_PATTERN.test(note),
  isAboutSiblings: (note: string): boolean => SIBLING_NOTE_PATTERN.test(note),
  isBirthRecord: (kind: string): boolean => birthRecordKinds.has(kind),
  levels: {
    [LinkLevel.DOCUMENT]: 'Confirmado por documento',
    [LinkLevel.FAMILY]: 'Confirmado pela família',
    [LinkLevel.PROBABLE]: 'Provável',
  },
  linkBetween: (child: string, word: string, parent: string): string =>
    `${child}, ${word} de ${parent}`,
  missing: 'Falta',
  parentLevel: (side: FamilySide, level: string): string =>
    `${parentWords[side].name}: ${level.toLowerCase()}`,
  parentage: (level: string): string => `parentesco: ${level.toLowerCase()}`,
  parentageOf: (side: FamilySide, level: string): string =>
    `${parentWords[side].link}: ${level.toLowerCase()}`,
  pathTo: (name: string): string => `Caminho até ${name}`,
  pathToViewer: 'Caminho até você',
  provenPath: (documentCount: number, familyCount: number): string => {
    const count = documentCount + familyCount;
    if (documentCount > 0 && familyCount > 0) {
      return `Os ${count} elos estão confirmados: ${documentCount} por documento e ${familyCount} pela família.`;
    }
    const means = familyCount > 0 ? 'pela família' : 'por documento';
    return count === 1
      ? `O elo está confirmado ${means}.`
      : `Os ${count} elos estão confirmados ${means}.`;
  },
  shortLevels: {
    [LinkLevel.DOCUMENT]: 'Por documento',
    [LinkLevel.FAMILY]: 'Pela família',
    [LinkLevel.PROBABLE]: 'Provável',
  },
  siblingLevel: (names: string, level: string): string => `Com ${names}: ${level.toLowerCase()}`,
  unexplainedDoubt: { missing: '', reason: 'Há indícios, mas nenhum papel fecha a prova.' },
  unlink: 'Descartar parentesco',
  weakLink: (level: string, reason: string | null): string =>
    reason == null ? level : `${level}: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`,
  weakPath: (weakCount: number, count: number): string =>
    count === 1 ? 'Falta provar o elo:' : `Falta provar ${weakCount} de ${count} elos:`,
  why: 'Por quê',
};

function asSentence(text: string): string {
  return END_PATTERN.test(text) ? text : `${text}.`;
}

export type Doubt = { missing: string; reason: string };

type ParentWords = { link: string; name: string };
