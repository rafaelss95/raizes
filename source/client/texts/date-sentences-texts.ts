import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { GenderWords } from '#source/client/family/relatives';
import { monthNameOf } from '#source/client/texts/birthdays-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';

const DISTANT_PATTERN = /^(\d+)[ºª] av[ôó]$/u;
const FIRST_DAY = '1º';
const agedAunts = ['tios', 'tios-avós', 'tios-bisavós'];
const coupleWords: ReadonlyArray<CoupleWord> = [
  kinshipCopy.ancestors.map((words, index) => ({
    plural: index === 0 ? 'pais' : `${words.feminine.toLowerCase()}s`,
    words,
  })),
  kinshipCopy.aunts.map((words, index) => ({ plural: agedAunts[index] ?? '', words })),
  { plural: 'sogros', words: kinshipCopy.parentInLaw },
].flat();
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

export function coupleKinText(first: string, second: string): string | null {
  const [, order] = DISTANT_PATTERN.exec(first) ?? [];
  const [, otherOrder] = DISTANT_PATTERN.exec(second) ?? [];
  if (order != null && order === otherOrder && first !== second) {
    return `seus ${order}ºs avós`;
  }
  const found = coupleWords.find(
    ({ words: { feminine, masculine } }) =>
      first !== second && [first, second].every((label) => [feminine, masculine].includes(label)),
  );
  return found == null ? null : `seus ${found.plural}`;
}

export function factSentenceText(subject: string, verb: string, date: string): string {
  return `${capitalizedText(subject)} ${verb} em ${date}.`;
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
  return `${capitalizedText(subject)} ${verb} ${moment}`;
}

export function openPersonText(name: string): string {
  return `${dateDetailsTexts.openPerson} de ${name}`;
}

export function personNoteText(name: string, note: string): string {
  return `${name}, ${note}`;
}

export function possessiveText(isOfWoman: boolean, kinship: string): string {
  return `${isOfWoman ? 'sua' : 'seu'} ${kinship.toLowerCase()}`;
}

export function capitalizedText(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function turningSentence(subject: string, age: number): string {
  return `${capitalizedText(subject)} faz ${countedText(age, 'ano', 'anos')} hoje`;
}

export function yearsUntilText(yearCount: number, timeUntil: string): string {
  return `Faz ${countedText(yearCount, 'ano', 'anos')} ${timeUntil}`;
}

type CoupleWord = { plural: string; words: GenderWords };

export type LifeLength = { dayCount: number; monthCount: number; yearCount: number };
