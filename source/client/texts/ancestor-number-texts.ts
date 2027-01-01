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
  explanation: (rootName: string, rootNumber: number): string =>
    `Cada antepassado tem um número, e ${rootName} é o ${rootNumber}. O do pai é sempre o dobro do número do filho, e o da mãe, o dobro mais um.`,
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
  otherNumbers: (numbers: ReadonlyArray<number>): string =>
    `Também ${ancestorNumberTexts.numbers(numbers)}, um para cada linha.`,
  possessive: ofViewer,
  probableLine: 'passa por parentesco provável',
  repeatedReason: 'Acontece quando dois parentes têm filhos juntos.',
  spokenLines: (count: number): string => `antepassado por ${count} linhas`,
  steps: (names: ReadonlyArray<string>): string => names.join(', '),
};

function numberText(number: number): string {
  return number.toLocaleString(SITE_LANGUAGE);
}
