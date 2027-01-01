import { countedText } from '@rafaelss95/toolkit/counted-text';

export const godparentWindowTexts = {
  caution: 'Isso não prova que seja a mesma pessoa.',
  count: (count: number): string =>
    count === 1
      ? 'Este nome aparece em um batismo'
      : `Este nome aparece em ${countedText(count, 'batismo', 'batismos')}`,
  documentClosed: 'Nenhum documento aberto para visitantes.',
  documentMissing: 'Ainda sem o documento no site.',
  godchild: { feminine: 'Afilhada', masculine: 'Afilhado', unknownSex: 'Afilhado ou afilhada' },
};
