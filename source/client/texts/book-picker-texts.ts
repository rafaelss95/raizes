import { pageCountText } from '#source/client/texts/book-texts';
import { viewCopy } from '#source/client/texts/view-texts';

export const bookPickerTexts = {
  allDocuments: 'Todos',
  allPeople: 'Todas',
  back: 'Voltar ao livro',
  branch: 'Ramo',
  choose: 'Escolher',
  directPeople: 'Só diretos',
  done: 'Pronto',
  everything: 'Usar tudo',
  generation: 'Geração',
  grouping: 'Ver por',
  hintAllDocuments: 'O livro leva todos os documentos.',
  hintAllPeople: 'O livro leva a ficha de todas as pessoas.',
  hintDirectPeople: 'Pais, avós, bisavós e assim por diante, sem os outros parentes.',
  hintProof: 'Os documentos que provam quem são os pais de cada um.',
  kind: 'Tipo',
  nothingFound: 'Nada encontrado',
  nothingFoundHint: 'Tente outro nome, ano ou tipo.',
  others: 'Outros parentes',
  proof: 'Principais',
  searchDocuments: 'Buscar por nome, ano ou tipo',
  searchPeople: 'Buscar por nome',
  severalBranches: 'Mais de um ramo',
  shortcuts: 'Atalhos',
};

export function chosenDocumentsText({ chosen, pageCount, total }: ChosenCount): string {
  if (chosen === 0) {
    return `${documentsText(total)}, fora do livro`;
  }
  const pagesText = pageCountText(pageCount);
  return chosen === total
    ? `${documentsText(total)}, ${pagesText}`
    : `${String(chosen)} de ${documentsText(total)}, ${pagesText}`;
}

export function chosenOfText(chosen: number, total: number): string {
  return `${String(chosen)} de ${String(total)}`;
}

export function chosenPeopleText({ chosen, total }: ChosenCount): string {
  const people = viewCopy.peopleCount(total);
  if (chosen === 0) {
    return `${people}, fora do livro`;
  }
  return chosen === total ? people : `${String(chosen)} de ${people}`;
}

function documentsText(count: number): string {
  return `${String(count)} ${count === 1 ? 'documento' : 'documentos'}`;
}

export function groupBoxText(title: string): string {
  return `Levar para o livro: ${title}`;
}

export function hintNear(generation: string): string {
  return `De você até a geração dos ${generation}.`;
}

export function ownChoiceText(count: string): string {
  return `Sua escolha: ${count}.`;
}

export function untilText(generation: string): string {
  return `Até ${generation}`;
}

export type ChosenCount = { chosen: number; pageCount: number; total: number };
