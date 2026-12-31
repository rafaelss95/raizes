import type { GenderWords } from '#source/client/family/relatives';
import { DateGroup, DateTrust } from '#source/client/family-dates/family-dates';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { monthNameOf } from '#source/client/texts/birthdays-texts';

export const datesCopy = {
  birthdayVerb: 'faz aniversário',
  groupsLabel: 'Quais datas',
  inMemory: 'Em memória',
  kindsLabel: 'Tipos de data dos antepassados',
  nextOne: 'A próxima vem aí:',
  noneRecorded: 'Quando um documento trouxer uma data assim, ela aparece aqui.',
  ownBirthday: 'Hoje é o seu aniversário',
};
export const groupNames = {
  [DateGroup.ALL]: 'Tudo',
  [DateGroup.ANCESTORS]: 'Antepassados',
  [DateGroup.BIRTHDAYS]: 'Aniversários',
} satisfies Record<DateGroup, string>;
export const kindNames = {
  [FactKind.BAPTISM]: 'Batismos',
  [FactKind.BIRTH]: 'Nascimentos',
  [FactKind.DEATH]: 'Falecimentos',
  [FactKind.MARRIAGE]: 'Casamentos',
} satisfies Record<FactKind, string>;
export const memoryVerbs = {
  [FactKind.BAPTISM]: {
    feminine: 'foi batizada',
    masculine: 'foi batizado',
    neutral: 'foi batizado',
  },
  [FactKind.BIRTH]: { feminine: 'nasceu', masculine: 'nasceu', neutral: 'nasceu' },
  [FactKind.DEATH]: { feminine: 'faleceu', masculine: 'faleceu', neutral: 'faleceu' },
  [FactKind.MARRIAGE]: { feminine: 'se casaram', masculine: 'se casaram', neutral: 'se casaram' },
} satisfies Record<FactKind, GenderWords>;
const groupAbsences = {
  [DateGroup.ALL]: 'Nenhuma data da família hoje.',
  [DateGroup.ANCESTORS]: 'Nenhuma data dos antepassados hoje.',
  [DateGroup.BIRTHDAYS]: 'Nenhum aniversário hoje.',
} satisfies Record<DateGroup, string>;
const kindAbsences = {
  [FactKind.BAPTISM]: 'Nenhum batismo hoje.',
  [FactKind.BIRTH]: 'Nenhum nascimento hoje.',
  [FactKind.DEATH]: 'Nenhum falecimento hoje.',
  [FactKind.MARRIAGE]: 'Nenhum casamento hoje.',
} satisfies Record<FactKind, string>;
const kindStarts = {
  [FactKind.BAPTISM]: 'Batismo',
  [FactKind.BIRTH]: 'Nasceu',
  [FactKind.DEATH]: 'Faleceu',
  [FactKind.MARRIAGE]: 'Se casaram',
} satisfies Record<FactKind, string>;
const memoryLeads = {
  [FactKind.BAPTISM]: '',
  [FactKind.BIRTH]: '',
  [FactKind.DEATH]: datesCopy.inMemory,
  [FactKind.MARRIAGE]: '',
} satisfies Record<FactKind, string>;
const trustNotes = {
  [DateTrust.PROBABLE]: 'Data provável',
  [DateTrust.PROVEN]: '',
  [DateTrust.TOLD]: 'Segundo a família',
} satisfies Record<DateTrust, string>;

export function absenceText(group: DateGroup, kind: FactKind | null): string {
  return kind == null ? groupAbsences[group] : kindAbsences[kind];
}

export function coupleText(first: string, second: string): string {
  return `${first} e ${second}`;
}

export function memoryLeadText(kind: FactKind): string {
  return memoryLeads[kind];
}

export function memoryNoteText(kind: FactKind, year: number, place: string): string {
  return `${kindStarts[kind]} em ${year}${place.length === 0 ? '' : `, ${place}`}`;
}

export function trustText(trust: DateTrust): string {
  return trustNotes[trust];
}

export function upcomingDayText(day: number, month: number, timeUntil: string): string {
  return `${day} de ${monthNameOf(month)}, ${timeUntil}`;
}
