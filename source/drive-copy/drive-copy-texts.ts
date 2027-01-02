import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { GenderWords } from '#source/client/family/relatives';
import { DocumentRole } from '#source/client/family/document-record';

export const documentRoleNames: Readonly<Record<DocumentRole, GenderWords | string>> = {
  [DocumentRole.AUTHOR]: 'quem escreveu',
  [DocumentRole.BAPTIZED]: {
    feminine: 'batizada',
    masculine: 'batizado',
    unknownSex: 'quem foi batizado',
  },
  [DocumentRole.BRIDE]: 'noiva',
  [DocumentRole.CHILD]: { feminine: 'filha', masculine: 'filho', unknownSex: 'filho ou filha' },
  [DocumentRole.CLERK]: 'escrivão',
  [DocumentRole.DECEASED]: 'quem faleceu',
  [DocumentRole.ENSLAVED]: 'pessoa escravizada',
  [DocumentRole.FATHER]: 'pai',
  [DocumentRole.GODFATHER]: 'padrinho',
  [DocumentRole.GODMOTHER]: 'madrinha',
  [DocumentRole.GRANDFATHER]: 'avô',
  [DocumentRole.GRANDMOTHER]: 'avó',
  [DocumentRole.GROOM]: 'noivo',
  [DocumentRole.HEAD]: 'chefe da casa',
  [DocumentRole.HEIR]: {
    feminine: 'herdeira',
    masculine: 'herdeiro',
    unknownSex: 'herdeiro ou herdeira',
  },
  [DocumentRole.INFORMANT]: 'quem declarou',
  [DocumentRole.MENTIONED]: {
    feminine: 'citada no texto',
    masculine: 'citado no texto',
    unknownSex: 'citado no texto',
  },
  [DocumentRole.MOTHER]: 'mãe',
  [DocumentRole.NEWBORN]: 'quem nasceu',
  [DocumentRole.PRIEST]: 'padre',
  [DocumentRole.RELATIVE]: 'parente',
  [DocumentRole.RESIDENT]: {
    feminine: 'moradora da casa',
    masculine: 'morador da casa',
    unknownSex: 'morador da casa',
  },
  [DocumentRole.SIBLING]: { feminine: 'irmã', masculine: 'irmão', unknownSex: 'irmão ou irmã' },
  [DocumentRole.SPOUSE]: {
    feminine: 'mulher',
    masculine: 'marido',
    unknownSex: 'marido ou mulher',
  },
  [DocumentRole.SUBJECT]: 'de quem o documento trata',
  [DocumentRole.WITNESS]: 'testemunha',
};
export const driveCopyTexts = {
  cited: (name: string, role: string): string => `${name} (${role})`,
  clue: 'Hipótese',
  clueInName: 'HIPÓTESE',
  dateHeading: 'Ano',
  documentHeading: 'Documento',
  eventHeading: 'Pessoa / Evento',
  introduction: (documentCount: number, date: string): string =>
    `Última atualização: ${date}. Total: ${countedText(documentCount, 'documento', 'documentos')}. Este índice é gerado a partir do site a cada publicação. O que for escrito aqui se perde na próxima.`,
  originHeading: 'Origem e referência',
  peopleHeading: 'Quem aparece',
  seeOrigin: 'Ver a origem',
  statusHeading: 'Status',
  title: 'Índice e origem dos documentos',
  treeFile: 'arvore.ged',
};
