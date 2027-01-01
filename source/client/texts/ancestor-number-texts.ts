import type { GenderWords } from '#source/client/family/relatives';
import { listedText } from '#source/client/texts/joined-text';

const SITE_LANGUAGE = 'pt-BR';
const ancestorWords: GenderWords = {
  feminine: 'antepassada',
  masculine: 'antepassado',
  unknownSex: 'antepassado',
};
const ofViewer: GenderWords = { feminine: 'Sua', masculine: 'Seu', unknownSex: 'Seu' };
export const ancestorNumberTexts = {
  ancestorWords,
  badge: (count: number): string => `${count}×`,
  explanation: (rootNumber: number): string =>
    `Cada antepassado tem um número. Quem está na base da árvore é o ${rootNumber}. O pai tem sempre o dobro do número do filho, e a mãe, o dobro mais um.`,
  heading: 'Número',
  linesHeading: 'Linhas',
  moreLines: (count: number): string => `Ver mais ${count}`,
  number: numberText,
  numbers: (numbers: ReadonlyArray<number>): string =>
    listedText(numbers.map((number) => numberText(number))),
  ofPerson: (word: string, rootName: string, count: number): string =>
    `${word.charAt(0).toUpperCase()}${word.slice(1)} de ${rootName} por ${count} linhas`,
  ofViewer: (mine: string, word: string, count: number): string =>
    `${mine} ${word} por ${count} linhas`,
  possessive: ofViewer,
  probableLine: 'passa por parentesco sem prova',
  repeatedExplanation: (badge: string): string =>
    `A mesma pessoa é antepassada por mais de um caminho. Acontece quando dois parentes têm filhos juntos. Cada caminho tem o seu número, e o sinal ${badge} no cartão diz quantos são.`,
  spokenLines: (count: number): string => `antepassado por ${count} linhas`,
  steps: (names: ReadonlyArray<string>): string => names.join(', '),
};

function numberText(number: number): string {
  return number.toLocaleString(SITE_LANGUAGE);
}
