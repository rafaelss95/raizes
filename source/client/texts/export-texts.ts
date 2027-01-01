import { groupedNumber } from '@rafaelss95/toolkit/counted-text';
import type { Quality } from '#source/client/export/source-quality';
import type { LinkLevel } from '#source/client/family/link-level';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { labeledText } from '#source/client/texts/labeled-text';

const HOME_PATTERN = /^(?:Onde morou|Mora|Residência)/u;
const documentKinds: Readonly<Partial<Record<LifeFact, string>>> = {
  [LifeFact.BAPTISM]: 'Batismo',
  [LifeFact.BIRTH]: 'Nascimento',
  [LifeFact.DEATH]: 'Óbito',
  [LifeFact.LATER_MARRIAGE]: 'Casamento',
  [LifeFact.MARRIAGE]: 'Casamento',
};
const proofs: Readonly<Record<Proof, string>> = {
  [Proof.BOOK]: 'só em livro de genealogia, sem documento',
  [Proof.CERTIFICATE]: 'certidão',
  [Proof.DOCUMENT]: 'documento',
  [Proof.FAMILY]: 'informado pela família, sem documento',
  [Proof.INDEXED]: 'registro indexado, sem a imagem original',
  [Proof.ORIGINAL]: 'imagem do registro original',
  [Proof.PROBABLE]: 'provável, por indícios',
};
export const exportTexts = {
  beforePattern: /^Antes de (?<limit>(?:\d\d\/\d\d\/)?\d{4})/u,
  birthdayPattern: /^Aniversário em \d\d\/\d\d/u,
  clue: 'Pista, ainda sem prova. Não confirma nada sobre esta pessoa.',
  documentKinds,
  formerCouple: 'Casal separado.',
  isHome: (label: string): boolean => HOME_PATTERN.test(label),
  isOccupation: (label: string): boolean => label.startsWith('Profiss'),
  otherPlace: 'Também neste lugar',
  outsideUnion: 'União com quem não tem ficha na árvore',
  partnerName: 'Casamento com quem não tem ficha na árvore',
  partners: 'União, não casamento.',
  placeholderName: 'O nome ainda está por confirmar.',
  probable: 'provável',
  probableFact: 'Provável, ainda sem prova.',
  proofs,
  searchNames: 'Outras grafias usadas na busca, nem todas em documento',
  siblings: 'Irmãos, com pais ainda por confirmar',
  site: 'Raízes',
  summary: 'Resumo',
  undisclosedMother: 'Mãe: não informada.',
  union: 'União',
  unknownProof: 'sem classificação no site',
};

export function certaintyText(proof: Proof | null): string {
  return `Grau de certeza: ${proof == null ? exportTexts.unknownProof : proofs[proof]}.`;
}

export function exportContentsText(personCount: number): string {
  return `São ${groupedNumber(personCount)} pessoas, com datas, lugares, notas e fontes. As imagens dos documentos ficam de fora.`;
}

export function exportFileName(day: string): string {
  return `raizes-arvore-${day}.ged`;
}

export function fileNoteText({ CLUE, INDEXED, PROVEN, WEAK }: typeof Quality): string {
  return [
    'Árvore da família exportada do site Raízes.',
    `Grau de certeza das fontes (QUAY): ${PROVEN} é certidão, documento ou imagem original; ${INDEXED} é registro só indexado; ${WEAK} é livro de genealogia, informação da família ou dado provável; ${CLUE} é pista sem prova.`,
    'A nota de cada pessoa diz se o parentesco com os pais foi confirmado por documento ou pela família, ou se é muito provável ou provável.',
    'O arquivo tem dados de pessoas vivas, marcados como confidenciais.',
  ].join('\n');
}

export function generalSourceTitle(proof: Proof): string {
  const text = proofs[proof];
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function hypothesisHeading(badge: string, title: string): string {
  return `Hipótese em aberto, ainda sem prova (${badge}): ${title}`;
}

export function parentageText(level: LinkLevel): string {
  return labeledText(confidenceTexts.heading, `${confidenceTexts.levels[level].toLowerCase()}.`);
}

export function toldByText(names: string): string {
  return `Relato da família: ${names}`;
}
