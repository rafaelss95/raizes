import { listedText } from '#source/client/texts/stories-texts';

export const unlinkTexts = {
  bothParents: 'O pai e a mãe',
  cancel: 'Cancelar',
  documentsLeave: (count: number): string =>
    count === 1
      ? `${count} documento que era só dessas pessoas sai do Acervo.`
      : `${count} documentos que eram só dessas pessoas saem do Acervo.`,
  father: 'Só o pai',
  kept: 'Nada é apagado. Fica tudo guardado, com o motivo, e dá para desfazer no Histórico da árvore.',
  leave: (count: number): string =>
    count === 1 ? `Sai da árvore ${count} pessoa` : `Saem da árvore ${count} pessoas`,
  leftWith: (count: number): string =>
    count === 1 ? `Saiu da árvore ${count} pessoa` : `Saíram da árvore ${count} pessoas`,
  mother: 'Só a mãe',
  nobodyLeaves: 'Ninguém sai da árvore. Só a ligação entre eles some.',
  reason: 'Por que descartar?',
  reasonExample: 'Ex.: o batismo traz o nome de outros pais',
  reasonMissing: 'Escreva o motivo. Uma frase curta basta.',
  reasonOf: 'Motivo',
  remove: 'Descartar',
  saving: 'Descartando…',
  settled: 'O parentesco desta pessoa não tem mais nada de provável para descartar.',
  sibling: 'Irmão ou irmã',
  stay: (names: ReadonlyArray<string>): string =>
    names.length === 1
      ? `${listedText(names)} continua na árvore, porque tem outra ligação com a família.`
      : `${listedText(names)} continuam na árvore, porque têm outra ligação com a família.`,
  unlinkedFrom: 'Ligação desfeita com',
  which: 'Qual parentesco?',
};
