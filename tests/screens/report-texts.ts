import { countedText } from '@rafaelss95/toolkit/counted-text';

export const reportTexts = {
  after: 'Agora',
  before: 'Antes',
  broken: 'Testes que falharam',
  changed: (count: number): string =>
    `${countedText(count, 'imagem mudou', 'imagens mudaram')}. O contorno vermelho marca onde.`,
  film: 'Filme',
  hidden: (count: number): string =>
    `Mais ${countedText(count, 'imagem mudou', 'imagens mudaram')}. Estão todas no arquivo "screens-report" desta execução.`,
  read: 'O que o leitor de tela lê mudou',
  run: 'Ver a execução',
  same: 'Nenhuma tela mudou.',
  screen: 'Tela',
  screens: {
    desktop: 'Computador',
    night: 'iPhone, escuro, tela comprida',
    phone: 'iPhone',
    safari: 'Safari',
  },
  title: '### Comparação das telas',
  tried: (count: number): string => `${countedText(count, 'teste rodou', 'testes rodaram')}.`,
} as const;
