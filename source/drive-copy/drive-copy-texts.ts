import { countedText } from '@rafaelss95/toolkit/counted-text';

export const driveCopyTexts = {
  clue: 'Hipótese',
  clueInName: 'HIPÓTESE',
  dateHeading: 'Ano',
  documentHeading: 'Documento',
  eventHeading: 'Pessoa / Evento',
  introduction: (documentCount: number, date: string): string =>
    `Última atualização: ${date}. Total: ${countedText(documentCount, 'documento', 'documentos')}. Este índice é gerado a partir do site a cada publicação. O que for escrito aqui se perde na próxima.`,
  originHeading: 'Origem e referência',
  seeOrigin: 'Ver a origem',
  statusHeading: 'Status',
  title: 'Índice e origem dos documentos',
  treeFile: 'arvore.ged',
};
