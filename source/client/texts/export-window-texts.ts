import { ExportScreen } from '#source/client/export/export-screens';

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
export const exportWindowTexts = { familyOnly: 'Só para quem é da família' };

type ExportOptionText = { explanation: string; name: string };
