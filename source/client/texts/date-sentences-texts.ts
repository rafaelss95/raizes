import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { Kinship } from '#source/client/texts/kinship-words';
import { monthNameOf } from '#source/client/texts/birthdays-texts';
import { capitalized } from '#source/client/texts/joined-text';
import { coupleKinship, kinshipInSentence } from '#source/client/texts/kinship-words';

const FIRST_DAY = '1º';
export const dateDetailsTexts = {
  age: 'Idade',
  document: 'Documento',
  documents: 'Documentos',
  godparents: 'Padrinhos',
  kinship: 'Parentesco',
  openPerson: 'Ver ficha',
  parents: 'Pais',
  people: 'Quem',
  place: 'Lugar',
  time: 'Tempo',
};

export function ageAtText({ dayCount, monthCount, yearCount }: LifeLength): string {
  if (yearCount > 0) {
    return countedText(yearCount, 'ano', 'anos');
  }
  return monthCount > 0
    ? countedText(monthCount, 'mês', 'meses')
    : countedText(dayCount, 'dia', 'dias');
}

export function birthdayOfText(subject: string, isOfWoman: boolean, isKin: boolean): string {
  const start = 'Hoje é aniversário';
  return isKin ? `${start} ${isOfWoman ? 'da' : 'do'} ${subject}` : `${start} de ${subject}`;
}

export function coupleKinText(first: Kinship | null, second: Kinship | null): string | null {
  const couple = first == null || second == null ? null : coupleKinship(first, second);
  return couple == null ? null : `seus ${kinshipInSentence(couple)}`;
}

export function factSentenceText(subject: string, verb: string, date: string): string {
  return `${capitalized(subject)} ${verb} em ${date}.`;
}

export function fullDateText(day: number, month: number, year: number | null): string {
  const dayText = day === 1 ? FIRST_DAY : String(day);
  return `${dayText} de ${monthNameOf(month)}${year == null ? '' : ` de ${year}`}`;
}

export function happenedText(date: string, place: string): string {
  return place.length === 0 ? date : `${date}, em ${place}`;
}

export function onThisDaySentence(subject: string, verb: string, yearCount: number): string {
  const moment =
    yearCount === 0 ? 'hoje' : `neste dia, há ${countedText(yearCount, 'ano', 'anos')}`;
  return `${capitalized(subject)} ${verb} ${moment}`;
}

export function openPersonText(name: string): string {
  return `${dateDetailsTexts.openPerson} de ${name}`;
}

export function personNoteText(name: string, note: string): string {
  return `${name}, ${note}`;
}

export function possessiveText(isOfWoman: boolean, kinship: Kinship): string {
  return `${isOfWoman ? 'sua' : 'seu'} ${kinshipInSentence(kinship)}`;
}

export function turningSentence(subject: string, age: number): string {
  return `${capitalized(subject)} faz ${countedText(age, 'ano', 'anos')} hoje`;
}

export function yearsUntilText(yearCount: number, timeUntil: string): string {
  return `Faz ${countedText(yearCount, 'ano', 'anos')} ${timeUntil}`;
}

export type LifeLength = { dayCount: number; monthCount: number; yearCount: number };
