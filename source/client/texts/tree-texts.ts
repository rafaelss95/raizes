import { countedText } from '@rafaelss95/toolkit/counted-text';
import { UnionKind } from '#source/client/family/union-kind';

const PARTNER_PATTERN = /^(?<partner>Companheir[ao]|Esposa|Ex-cônjuge|Marido|Namorad[ao]) .*/u;
const TOLD_PATTERN = /informad[ao]/iu;
export const treeCopy = {
  birthYears: (first: number, last: number): string =>
    first === last ? String(first) : `${first} a ${last}`,
  budLabel: (isOpen: boolean, label: string, name: string): string =>
    `${isOpen ? 'Fechar' : 'Abrir'} ${label.toLowerCase()} de ${name}`,
  childCount: (count: number, isOnlyFemale: boolean): string =>
    isOnlyFemale ? countedText(count, 'filha', 'filhas') : countedText(count, 'filho', 'filhos'),
  closeLimbs: 'Fechar ramos',
  father: 'Pai',
  isToldByFamily: (text: string): boolean => TOLD_PATTERN.test(text),
  mixedProof: 'Filiação em documento, data informada pela família',
  mother: 'Mãe',
  openLimbs: 'Abrir ramos',
  parents: 'Pais',
  proofBook: 'Livro de genealogia (sem documento ainda)',
  proofCertificate: 'Certidão civil',
  proofFamily: 'Informado pela família (sem certidão ainda)',
  proofIndexed: 'Indexado (imagem restrita)',
  proofOriginal: 'Imagem original lida',
  proofProbable: 'Provável, por indícios',
  separatedSign: 'Separados',
  shortPartner: (kinship: string): string => kinship.replace(PARTNER_PATTERN, '$<partner>'),
  shortRoot: 'Base',
  siblingCount: (count: number, isOnlyFemale: boolean): string =>
    isOnlyFemale ? countedText(count, 'irmã', 'irmãs') : countedText(count, 'irmão', 'irmãos'),
  unionForGuest: (one: string, other: string): string => `Casal: ${one} e ${other}`,
  unionLabels: {
    [UnionKind.MARRIED]: (one: string, other: string): string => `Casados: ${one} e ${other}`,
    [UnionKind.SEPARATED]: (one: string, other: string): string => `Separados: ${one} e ${other}`,
    [UnionKind.UNMARRIED]: (one: string, other: string): string =>
      `Sem casamento registrado: ${one} e ${other}`,
  },
  vacancyLabel: (parent: string, name: string): string =>
    `${parent} de ${name} ainda não identificado. Sugerir informação`,
};
