import type { PageValues } from '#source/client/texts/page-texts';

export const pageShellTexts = {
  canopyView: 'Copa',
  centerTree: 'Centralizar a árvore',
  familyView: 'Família',
  fanView: 'Leque',
  frameTree: 'Enquadrar a árvore na tela',
  generationsView: 'Gerações',
  legend: 'Legenda',
  linesView: 'Linhas',
  mapView: 'Mapa',
  minusSign: '−',
  notifications: 'Notificações',
  plusSign: '+',
  searchFamily: 'Buscar pessoa ou documento',
  suggest: 'Sugerir informação',
  tree3DView: ({ dimensionCount }: PageValues): string => `${String(dimensionCount)}D`,
  view: 'Visualização',
  zoomIn: 'Aumentar zoom',
  zoomOut: 'Diminuir zoom',
} as const;
