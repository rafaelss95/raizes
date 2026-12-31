import { listedText } from '#source/client/texts/stories-texts';

export const cardWords = { month: (month: string, year: string): string => `${month}/${year}` };
export const familyFileTexts = {
  branch: (branchNames: ReadonlyArray<string>): string => `Ramo ${branchNames.join(' / ')}`,
  branchExplanation: (firstNames: ReadonlyArray<string>): string =>
    `os antepassados ${listedText(firstNames.map((name) => fromText(name)))} e quem descende deles`,
  brandLabel: (branchNames: ReadonlyArray<string>): string => `Raízes: ${listedText(branchNames)}`,
  clue: 'Pista',
  description: (branchNames: ReadonlyArray<string>): string =>
    `A árvore genealógica da família ${listedText(branchNames)}`,
  toCheck: 'A conferir',
  updated: (date: string, name: string): string => `Dados atualizados em ${date}, por ${name}.`,
};

export function fromText(name: string): string {
  return `de ${name}`;
}

export function inText(name: string): string {
  return `em ${name}`;
}
