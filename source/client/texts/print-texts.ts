import type { FamilySide } from '#source/client/family/family-types';
import type { PaperSize } from '#source/client/scenes/print-tree/print-types';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { viewCopy } from '#source/client/texts/view-texts';

const DOT = ' · ';
const models = {
  [PrintModel.CANOPY]: {
    explanation: 'Os antepassados mais próximos, com nomes grandes. Fica bem em um quadro.',
    fileWord: 'copa',
    name: 'Copa',
  },
  [PrintModel.FAMILY]: {
    explanation: 'Todo mundo, com tios, primos e casamentos. Boa para uma festa da família.',
    fileWord: 'familia-toda',
    name: 'Família toda',
  },
  [PrintModel.RINGS]: {
    explanation: 'Todos os antepassados, em anéis de tronco. Cada anel é uma geração.',
    fileWord: 'aneis',
    name: 'Anéis',
  },
} satisfies Record<PrintModel, ModelText>;
export const printTexts = {
  branchLine: (names: ReadonlyArray<string>, firstName: string): string =>
    names.length === 0 ? `A ÁRVORE DE ${firstName.toUpperCase()}` : names.join(DOT).toUpperCase(),
  childrenOf: (firstName: string, isEveryoneFemale: boolean): string =>
    `${isEveryoneFemale ? 'Filhas' : 'Filhos'} de ${firstName}`,
  closeView: 'Ver de perto',
  drawing: 'Desenhando a árvore…',
  failure: 'Não deu para desenhar a árvore agora. Tente novamente.',
  fileTitle: (model: PrintModel, firstName: string): string =>
    `Raízes: ${models[model].name}, ${firstName}`,
  peerGeneration: (firstName: string): string => `${firstName} e primos`,
  probable: 'provável',
  probableLegend: 'Parentesco provável, ainda sem prova direta',
  save: 'Baixar PDF',
  saving: 'Preparando o PDF…',
  siblingsOf: (firstName: string, isEveryoneFemale: boolean): string =>
    `${isEveryoneFemale ? 'Irmãs' : 'Irmãos'} de ${firstName}`,
  sides: { father: 'Família do pai', mother: 'Família da mãe' } satisfies Record<
    FamilySide,
    string
  >,
  smallLetters: 'Neste papel os nomes ficam pequenos, para ler de perto.',
  stillUnknown: 'ainda por descobrir',
  trim: (millimeters: number): string =>
    `O PDF já vai com ${millimeters} mm de sobra para o corte da gráfica.`,
  unnamedChild: 'Mais um filho ou filha',
  wholeView: 'Ver inteira',
};
export function elderText(distance: number): string {
  const { link } = viewCopy.elderGeneration(distance);
  return link === viewCopy.elderGeneration(Infinity).link ? `${distance - 1}ºs avós` : link;
}

export function generationRowText(distance: number, firstName: string): string {
  if (distance === 0) {
    return printTexts.peerGeneration(firstName);
  } else if (distance < 0) {
    return (viewCopy.descendantGeneration(-distance) ?? viewCopy.youngerGeneration).link;
  }
  return distance === 1 ? 'Pais e tios' : elderText(distance);
}

export function modelText(model: PrintModel): ModelText {
  return models[model];
}

export function paperDetail(across: number, down: number): string {
  return `${across} × ${down} cm`;
}

export function paperName(paper: PaperSize): string {
  return paper.toUpperCase();
}

export function printFileName(model: PrintModel, paper: PaperSize, name: string): string {
  return `raizes-${models[model].fileWord}-${name}-${paper}.pdf`;
}

export function ringSentence(firstName: string, lastGeneration: string): string {
  return `Cada anel é uma geração. No centro, ${firstName}. No último anel, os ${lastGeneration.toLowerCase()}.`;
}

type ModelText = { explanation: string; fileWord: string; name: string };
