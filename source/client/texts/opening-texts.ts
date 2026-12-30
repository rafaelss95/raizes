import { countForm } from '@rafaelss95/toolkit/counted-text';

export enum Greeting {
  BIRTHDAY = 'birthday',
  NAME = 'name',
  VIEWER = 'viewer',
}
const ancestorWords = [
  { feminine: ['mãe', 'mães'], masculine: ['pai', 'pais'] },
  { feminine: ['avó', 'avós'], masculine: ['avô', 'avós'] },
  { feminine: ['bisavó', 'bisavós'], masculine: ['bisavô', 'bisavós'] },
  { feminine: ['trisavó', 'trisavós'], masculine: ['trisavô', 'trisavós'] },
  { feminine: ['tetravó', 'tetravós'], masculine: ['tetravô', 'tetravós'] },
  { feminine: ['pentavó', 'pentavós'], masculine: ['pentavô', 'pentavós'] },
  { feminine: ['hexavó', 'hexavós'], masculine: ['hexavô', 'hexavós'] },
  { feminine: ['heptavó', 'heptavós'], masculine: ['heptavô', 'heptavós'] },
  { feminine: ['octavó', 'octavós'], masculine: ['octavô', 'octavós'] },
  { feminine: ['eneavó', 'eneavós'], masculine: ['eneavô', 'eneavós'] },
  { feminine: ['decavó', 'decavós'], masculine: ['decavô', 'decavós'] },
] as const;
export const openingTexts = { enter: 'Ver a árvore', enterOwn: 'Ver minha árvore', you: 'você' };

export function ancestorCountText(count: number, who: string): string {
  return `${countForm(count, 'pessoa veio', 'pessoas vieram')} antes de ${who}`;
}

export function descendantCountText(count: number): string {
  return `e ${String(count)} já ${countForm(count, 'veio', 'vieram')} depois`;
}

export function enteredGenerationText(generation: EnteredGeneration): string {
  const { count, isWomenOnly, isYou, level } = generation;
  const words = ancestorWords[level - 1] ?? distantAncestorWords(level);
  const [one = '', many = ''] = isWomenOnly ? words.feminine : words.masculine;
  const word = countForm(count, one, many);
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

export function unknownAncestorsText(who: string): string {
  return `Ainda falta descobrir quem veio antes de ${who}`;
}

function distantAncestorWords(level: number): AncestorWords {
  const many = `avós em ${level - 1}º grau`;
  return { feminine: [`${level - 1}ª avó`, many], masculine: [`${level - 1}º avô`, many] };
}

function possessiveText(isWomenOnly: boolean, isYou: boolean): string {
  if (isYou) {
    return isWomenOnly ? 'sua' : 'seu';
  }
  return isWomenOnly ? 'a' : 'o';
}

type AncestorWords = { feminine: ReadonlyArray<string>; masculine: ReadonlyArray<string> };

export type EnteredGeneration = {
  count: number;
  isWomenOnly: boolean;
  isYou: boolean;
  level: number;
};
