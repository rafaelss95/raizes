import { countForm } from '@rafaelss95/toolkit/counted-text';

export const absenceTexts = {
  bringBack: 'Trazer de volta',
  close: 'Fechar',
  dots: 'Cada ponto é alguém que descende desta pessoa.',
  onlyYou: 'Essa pessoa é você.',
  see: 'Ver o que mudaria',
  title: 'E se não existisse?',
  who: 'Ver quem são',
  you: 'você',
  youAreOne: 'Você é uma delas.',
  youStay: 'Você continuaria aqui.',
};

export function absenceQuestion(name: string): string {
  return `E se ${name} não existisse?`;
}

export function absentCountText(count: number): string {
  return countForm(
    count,
    'pessoa da árvore também não existiria',
    'pessoas da árvore também não existiriam',
  );
}

export function isOneText(name: string, count: number): string {
  return count === 1 ? `Essa pessoa é ${name}.` : `${name} é uma delas.`;
}

export function pathText(who: string): string {
  return `A linha dourada vai até ${who}.`;
}

export function staysText(name: string): string {
  return `${name} continuaria aqui.`;
}
