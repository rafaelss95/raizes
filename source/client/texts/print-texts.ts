import type { FamilySide } from '#source/client/family/family-types';
import type {
  GenerationLimit,
  PaperSize,
  SheetGrid,
} from '#source/client/scenes/print-tree/print-types';
import { UnionKind } from '#source/client/family/union-kind';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { ancestorWords } from '#source/client/texts/generation-words';
import { numberedKinship } from '#source/client/texts/kinship-words';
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
    explanation: 'Os antepassados, em anéis de tronco. Cada anel é uma geração.',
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
  failure: 'Não deu para desenhar a árvore agora. Tente de novo.',
  fewerGenerations: ({ known, shown }: GenerationLimit, hasRoomInLarger: boolean): string => {
    const larger = hasRoomInLarger ? ', e mais em um papel maior' : '';
    return `Cabem ${shown} das ${known} gerações com letra legível${larger}.`;
  },
  fileTitle: (model: PrintModel, firstName: string): string =>
    `Raízes: ${models[model].name}, ${firstName}`,
  onlyShown: 'Entra só quem aparece na árvore agora. Para levar mais gente, mude os Filtros.',
  otherGenerations: 'As outras saem na Família toda.',
  otherGenerationsFiltered: 'As outras saem na Família toda, com os Filtros mostrando todo mundo.',
  peerGeneration: (firstName: string): string => `${firstName} e primos`,
  probableLegend: 'Parentesco ainda sem prova direta',
  save: 'Baixar PDF',
  saving: 'Preparando o PDF…',
  severalSheets: ({ across, down }: SheetGrid): string => {
    const rows = down === 1 ? 'em uma fileira' : `em ${down} fileiras de ${across}`;
    return `São ${across * down} folhas deste papel, ${rows}. Junte na ordem do PDF, da esquerda para a direita e de cima para baixo.`;
  },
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
  unionLegend: {
    [UnionKind.MARRIED]: 'Casados',
    [UnionKind.UNMARRIED]: 'Sem casamento registrado',
  },
  unnamedChild: 'Mais um filho ou filha',
  wholeView: 'Ver inteira',
};
export function generationRowText(distance: number, firstName: string): string {
  if (distance === 0) {
    return printTexts.peerGeneration(firstName);
  } else if (distance < 0) {
    return viewCopy.descendantGeneration(-distance).link;
  }
  return distance === 1 ? 'Pais e tios' : viewCopy.elderGeneration(distance).link;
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

export function ringSentence(firstName: string, lastDistance: number, left: number): string {
  const rest = left === 1 ? 'mais uma geração' : `mais ${left} gerações`;
  const ending = left === 0 ? '' : ` A árvore continua por ${rest}.`;
  return `Cada anel é uma geração. No centro, ${firstName}. No último anel, os ${numberedKinship(ancestorWords(lastDistance).plural)}.${ending}`;
}

type ModelText = { explanation: string; fileWord: string; name: string };
