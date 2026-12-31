import { countedText } from '@rafaelss95/toolkit/counted-text';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';

const anniversaryVerbs = {
  [FactKind.BAPTISM]: 'recebeu o batismo',
  [FactKind.BIRTH]: 'nasceu',
  [FactKind.DEATH]: 'faleceu',
  [FactKind.MARRIAGE]: 'se casaram',
} satisfies Record<FactKind, string>;
export const dateNoticesTexts = {
  ownBirthday: 'Feliz aniversário!',
  ownBirthdayDetail: 'Hoje o dia é seu.',
  today: 'Hoje',
};

export function anniversaryText(yearCount: number, subject: string, kind: FactKind): string {
  return `Hoje faz ${yearsText(yearCount)} que ${subject} ${anniversaryVerbs[kind]}`;
}

export function birthdayText(name: string): string {
  return `Hoje é aniversário de ${name}`;
}

export function deathText(yearCount: number): string {
  return `Hoje faz ${yearsText(yearCount)} do falecimento`;
}

export function memoryText(name: string): string {
  return `Em memória de ${name}`;
}

export function possessiveText(isOfWoman: boolean, kinship: string): string {
  return `${isOfWoman ? 'sua' : 'seu'} ${kinship.toLowerCase()}`;
}

export function sentencesText(sentences: ReadonlyArray<string>): string {
  return sentences
    .flatMap((sentence) =>
      sentence.length === 0 ? [] : [`${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`],
    )
    .join(' ');
}

export function turningText(age: number, subject: string): string {
  return `${subject} faz ${yearsText(age)}`.trim();
}

function yearsText(count: number): string {
  return countedText(count, 'ano', 'anos');
}
