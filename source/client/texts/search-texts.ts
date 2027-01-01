import { countedText } from '@rafaelss95/toolkit/counted-text';

export const searchTexts = {
  documents: (count: number): string => countedText(count, 'documento', 'documentos'),
  empty: 'Nada encontrado',
  emptyHint: 'Tente outro nome ou outra palavra.',
  inDocuments: 'Nos documentos',
  people: (count: number): string => countedText(count, 'pessoa', 'pessoas'),
};
