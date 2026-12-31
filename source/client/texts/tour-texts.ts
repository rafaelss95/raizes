export const tourTexts = {
  edit: { text: 'Toque no lápis para completar ou corrigir a ficha.', title: 'Sabe algo a mais?' },
  finish: 'Concluir',
  label: 'Como usar o site',
  next: 'Próximo',
  openSheet: 'Abrir a ficha',
  own: {
    text: 'A árvore começa em você. Arraste para ver o resto da família.',
    title: 'Você está aqui',
  },
  replay: 'Para ver de novo, abra o menu e toque em Como usar o site.',
  search: { text: 'A lupa acha qualquer pessoa da família pelo nome.', title: 'Procure alguém' },
  sheet: {
    text: 'Toque em uma pessoa para ver as datas, o parentesco e os documentos dela.',
    title: 'Conheça cada um',
  },
  skip: 'Pular',
  step: (position: number, count: number): string => `${String(position)} de ${String(count)}`,
  suggest: {
    text: 'Toque em Sugerir e conte. Tudo é conferido antes de entrar na árvore.',
    title: 'Sabe algo a mais?',
  },
  understood: 'Entendi',
};
