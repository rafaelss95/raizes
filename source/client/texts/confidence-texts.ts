import type { GenderWords } from '#source/client/family/relatives';
import { LinkLevel } from '#source/client/family/link-level';

const PARENTS_NOTE_PATTERN = /^Os pais\b/u;
const REPEATED_LEVEL_PATTERN = /^Os pais(?: del[ae])? são prováveis\. /u;
const childOf: GenderWords = { feminine: 'filha', masculine: 'filho', neutral: 'filho(a)' };
export const confidenceTexts = {
  birthSourcesOf: (name: string): ReadonlyArray<string> =>
    ['nascimento', 'batismo'].map((record) => `${record} de ${name}`.toLowerCase()),
  childOf,
  documentReason: 'Há documento que cita os pais',
  guestPath: 'Só conta os elos entre pessoas falecidas.',
  heading: 'Filiação',
  isAboutParents: (note: string): boolean => PARENTS_NOTE_PATTERN.test(note),
  levels: {
    [LinkLevel.BOOK]: 'Só em livro',
    [LinkLevel.DOCUMENT]: 'Documento',
    [LinkLevel.FAMILY]: 'Relato da família',
    [LinkLevel.PROBABLE]: 'Provável',
  },
  linkBetween: (child: string, word: string, parent: string): string =>
    `${child}, ${word} de ${parent}`,
  parentage: (level: string): string => `filiação: ${level.toLowerCase()}`,
  pathTo: (name: string): string => `Caminho até ${name}`,
  pathToViewer: 'Caminho até você',
  provenPath: (count: number): string =>
    count === 1 ? 'O elo tem documento.' : `Os ${count} elos têm documento.`,
  weakPath: (weakCount: number, count: number): string =>
    count === 1
      ? 'O elo ainda não tem documento:'
      : `${weakCount} de ${count} elos ainda sem documento:`,
  withoutRepeatedLevel: (note: string): string => note.replace(REPEATED_LEVEL_PATTERN, ''),
};
