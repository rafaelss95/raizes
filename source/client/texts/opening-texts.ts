import { countForm } from '@rafaelss95/toolkit/counted-text';
import { ancestorWords } from '#source/client/texts/generation-words';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

const MOTHERS = 'mães';

export enum Greeting {
  BIRTHDAY = 'birthday',
  NAME = 'name',
  VIEWER = 'viewer',
}
export const openingTexts = {
  enter: 'Ver a família',
  enterOwn: 'Ver minha família',
  nearestOwn: 'Você, seus pais e seus avós',
  readBestStories: 'Ler as melhores histórias',
  readBestStoriesHint: 'As mais curiosas, em poucos minutos',
  readOwnHistory: 'Ver minha história',
  showDocuments: 'Ver os documentos',
  showDocumentsHint: 'Certidões e papéis antigos',
  whereToStart: 'Por onde você quer começar?',
  you: 'você',
};

export function ancestorCountText(count: number, who: string): string {
  return `${countForm(count, 'pessoa veio', 'pessoas vieram')} antes de ${who}`;
}

export function descendantCountText(count: number): string {
  return `e ${String(count)} já ${countForm(count, 'veio', 'vieram')} depois`;
}

export function enteredGenerationText(generation: EnteredGeneration): string {
  const { count, isWomenOnly, isYou, level } = generation;
  const { feminine, masculine, plural } = ancestorWords(level);
  const many = isWomenOnly && level === 1 ? MOTHERS : kinshipInSentence(plural);
  const word = countForm(count, kinshipInSentence(isWomenOnly ? feminine : masculine), many);
  const article = countForm(
    count,
    possessiveText(isWomenOnly, isYou),
    `${possessiveText(isWomenOnly, isYou)}s`,
  );
  if (level === 1) {
    return `${article} ${word}`;
  }
  return `incluindo ${article} ${count === 1 ? word : `${String(count)} ${word}`}`;
}

export function greetingText(name: string, greeting: Greeting): string {
  switch (greeting) {
    case Greeting.BIRTHDAY:
      return `Feliz aniversário, ${name}`;
    case Greeting.NAME:
      return name;
    case Greeting.VIEWER:
      return `Olá, ${name}`;
  }
}

export function nearestText(name: string): string {
  return `${name}, os pais e os avós`;
}

export function historyHint(count: number): string {
  return `${String(count)} nomes escritos à mão na época`;
}

export function historyTitle(name: string): string {
  return `Ver a história de ${name}`;
}

export function treeBeginningText(who: string): string {
  return `A árvore começa em ${who}`;
}

export function unknownAncestorsText(who: string): string {
  return `Ainda falta descobrir quem veio antes de ${who}`;
}

function possessiveText(isWomenOnly: boolean, isYou: boolean): string {
  if (isYou) {
    return isWomenOnly ? 'sua' : 'seu';
  }
  return isWomenOnly ? 'a' : 'o';
}

export type EnteredGeneration = {
  count: number;
  isWomenOnly: boolean;
  isYou: boolean;
  level: number;
};
