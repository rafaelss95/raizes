import { ExportScreen } from '#source/client/export/export-screens';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';

export const exportOptionTexts = {
  [ExportScreen.FILE]: {
    explanation: 'O arquivo da árvore, para o MyHeritage e outros',
    name: 'Para outros programas',
  },
  [ExportScreen.IMAGE]: {
    explanation: 'Um cartão da árvore, para guardar ou mandar no WhatsApp',
    name: 'Imagem',
  },
  [ExportScreen.PRINT]: {
    explanation: 'Em PDF, para um quadro ou uma festa da família',
    name: 'Para imprimir',
  },
} satisfies Record<Exclude<ExportScreen, ExportScreen.HOME>, ExportOptionText>;
export const exportReportTexts = {
  [ReportKind.DESCENDANTS]: {
    explanation: 'Todos os que vieram de uma pessoa ou de um casal, por geração',
    name: 'Descendentes',
  },
  [ReportKind.FAMILY_SHEET]: {
    explanation: 'Uma página por casal, com os pais, os filhos e os documentos',
    name: 'Folha de família',
  },
} satisfies Record<ReportKind, ExportOptionText>;
export const exportWindowTexts = {
  dossier: {
    explanation: 'A ficha e todos os documentos, em PDF ou ZIP',
    name: 'Dossiê de uma pessoa',
  },
  familyOnly: 'Só para quem é da família',
};

export type ExportOptionText = { explanation: string; name: string };
