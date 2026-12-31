import { monthNameOf } from '#source/client/texts/birthdays-texts';

export const documentTitlePatterns = { baptism: /^Batismo/u, marriage: /^Casamento/u };
export const timelineCopy = {
  approximateYear: 'Ano aproximado',
  baptized: { feminine: 'foi batizada', masculine: 'foi batizado', unknownSex: 'foi batizado' },
  married: 'se casaram',
  originalBook: 'Ver o livro original',
  sameDay: 'No mesmo dia',
  suggest: 'Sugerir informação',
  today: 'Hoje',
  wasBorn: 'nasceu',
  you: 'Você',
};

export function coupleHtml(names: ReadonlyArray<string>): string {
  return names.map((name) => `<b class="fact-name">${name}</b>`).join(' e ');
}

export function diedText(age: number | null): string {
  if (age == null) {
    return 'faleceu';
  }
  return age === 1 ? `faleceu, com ${age} ano` : `faleceu, aos ${age} anos`;
}

export function factDateText(day: number, month: number): string {
  const monthName = monthNameOf(month);
  return day === 0
    ? `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)}`
    : `${day === 1 ? `${day}º` : String(day)} de ${monthName}`;
}

export function withoutYearText(peopleCount: number): string {
  return peopleCount === 1
    ? `${peopleCount} pessoa ainda está sem nenhum ano.`
    : `${peopleCount} pessoas ainda estão sem nenhum ano.`;
}

export function yearsLaterText(yearCount: number): string {
  return `${yearCount} anos depois`;
}
