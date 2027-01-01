import type { DateKinds } from '#source/client/family-dates/family-dates';
import type { GenderWords } from '#source/client/family/relatives';
import { DateGroup, DateTrust } from '#source/client/family-dates/family-dates';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { monthNameOf } from '#source/client/texts/birthdays-texts';

export const datesCopy = {
  birthdayVerb: 'faz aniversário',
  groupsLabel: 'Quais datas',
  inMemory: 'Em memória',
  kindsLabel: 'Tipo de data',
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
    unknownSex: 'foi batizado',
  },
  [FactKind.BIRTH]: 'nasceu',
  [FactKind.DEATH]: 'faleceu',
  [FactKind.MARRIAGE]: 'se casaram',
} satisfies Record<FactKind, GenderWords | string>;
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

export function absenceText(group: DateGroup, kinds: DateKinds): string {
  const [kind = null, ...others] = kinds ?? [];
  return kind == null || others.length > 0 ? groupAbsences[group] : kindAbsences[kind];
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
