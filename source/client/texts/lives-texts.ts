import { countedText, countForm } from '@rafaelss95/toolkit/counted-text';
import { listedText } from '#source/client/texts/joined-text';

export const livesTexts = {
  close: 'Fechar',
  continue: 'Continuar',
  explained: 'Cada linha é uma vida. Cada ponto é alguém com uma data só. Role a tela.',
  nobody: 'Ninguém com data conhecida neste ano.',
  pause: 'Pausar',
  person: 'Ver a ficha',
  play: 'Ver o tempo passar',
  playAgain: 'Ver de novo',
};

export function aliveText({ count, isToday, names }: AliveWords): string {
  if (count === 0) {
    return livesTexts.nobody;
  }
  const people = countedText(count, 'pessoa da família', 'pessoas da família');
  const among = names.length === 0 ? '' : `, entre elas ${listedText(names)}`;
  const verb = isToday ? countForm(count, 'vive', 'vivem') : countForm(count, 'vivia', 'viviam');
  return `Ao menos ${people} ${verb}${count === 1 ? '' : among}.`;
}

export function lifeYearsText(name: string, { from, to }: LifeYears): string {
  return from === to
    ? `${name}, em ${String(from)}`
    : `${name}, de ${String(from)} a ${String(to)}`;
}

type AliveWords = { count: number; isToday: boolean; names: ReadonlyArray<string> };

type LifeYears = { from: number; to: number };
