export const searchTexts = {
  documents: (count: number): string =>
    `${String(count)} ${count === 1 ? 'documento' : 'documentos'}`,
  empty: 'Nada encontrado',
  emptyHint: 'Tente outro nome ou outra palavra.',
  inDocuments: 'Nos documentos',
  people: (count: number): string => `${String(count)} ${count === 1 ? 'pessoa' : 'pessoas'}`,
};
