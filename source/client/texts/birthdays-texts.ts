import type { ToldDate } from '#source/client/birthdays/told-dates';

export const monthNames = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;
const FIRST_DAY = '1º';
const TOLD_BIRTHDAY_PATTERN =
  /^Aniversário: (?<date>\d{2}\/\d{2}(?:\/\d{4})?)(?: \(ano não informado\))?\.$/u;
export const birthdaysCopy = {
  add: 'Adicionar',
  cancel: 'Cancelar',
  changeName: 'Trocar nome',
  connectionFailure: 'Sem conexão. Tente de novo.',
  correct: 'Corrigir',
  dayLabel: 'Dia',
  failure: 'Não foi possível enviar agora. Tente de novo em instantes.',
  futureDate: 'Essa data ainda não chegou.',
  monthLabel: 'Mês',
  otherSender: 'Digite seu nome',
  otherSenderExample: 'Ex.: Ana Moreira',
  save: 'Salvar',
  saving: 'Salvando...',
  senderLabel: 'Seu nome',
  senderMissing: 'Escreva seu nome.',
  tomorrow: 'amanhã',
  unknownDay: '?',
  withoutDate: 'Sem aniversário',
  withoutDateHint: 'Sabe o dia de alguém? Toque no nome para sugerir.',
  yearLabel: 'Ano (opcional)',
};

export function birthdayMessageText(date: string, hasYear: boolean): string {
  return `Aniversário: ${date}${hasYear ? '' : ' (ano não informado)'}.`;
}

export function invalidDayText(first: number, last: number): string {
  return `Escreva o dia, de ${first} a ${last}.`;
}

export function invalidMonthText(first: number, last: number): string {
  return `Escreva o mês, de ${first} a ${last}.`;
}

export function invalidYearText(digitCount: number): string {
  return `Escreva o ano com ${digitCount} números ou deixe em branco.`;
}

export function missingDayText(day: number, month: number, year: string): string {
  return `${capitalized(monthNameOf(month))}${year.length === 0 ? '' : ` de ${year}`} não tem dia ${day}.`;
}

export function monthDayText(day: number, month: number): string {
  return `${day === 1 ? FIRST_DAY : String(day)} de ${monthNameOf(month)}`;
}

export function monthNameOf(month: number): string {
  return monthNames[month - 1] ?? '';
}

export function monthTitleText(month: number, year: number | null): string {
  return capitalized(`${monthNameOf(month)}${year == null ? '' : ` de ${year}`}`);
}

export function timeUntilTexts(monthCount: number, dayCount: number): ReadonlyArray<string> {
  const parts = [
    monthCount === 0 ? [] : [monthCountText(monthCount)],
    dayCount === 0 ? [] : [dayCountText(dayCount)],
  ].flat();
  return parts.map((part, index) => `${index === 0 ? 'em' : 'e'} ${part}`);
}

export function todayCountText(birthdayCount: number): string {
  return `${birthdayCount} hoje`;
}

export function todayTitleText(day: number, month: number): string {
  return `Hoje, ${monthDayText(day, month)}`;
}

export function toldDateText({ day, month, year }: ToldDate): string {
  const yearText = year == null ? '' : ` de ${year}`;
  return `${monthDayText(day, month)}${yearText}. Aguardando revisão`;
}

export function turningAgeText(age: number): string {
  return age === 1 ? `faz ${age} ano` : `faz ${age} anos`;
}

function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function dayCountText(dayCount: number): string {
  return dayCount === 1 ? `${dayCount} dia` : `${dayCount} dias`;
}

function monthCountText(monthCount: number): string {
  return monthCount === 1 ? `${monthCount} mês` : `${monthCount} meses`;
}

export function toldBirthday(message: string): string | null {
  return TOLD_BIRTHDAY_PATTERN.exec(message.trim())?.groups?.date ?? null;
}
