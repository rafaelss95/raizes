import type { Anniversary, UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { Person } from '#source/client/family/family-types';
import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import { nextAnniversary, upcomingBirthdays } from '#source/client/birthdays/upcoming-birthdays';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { collectFacts, FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { panelCopy } from '#source/client/texts/panel-texts';

const BIRTHDAY_KEY = 'birthday';
const KEY_SEPARATOR = '-';

export enum DateGroup {
  ALL = 'all',
  ANCESTORS = 'ancestors',
  BIRTHDAYS = 'birthdays',
}

export enum DateTrust {
  PROBABLE = 'probable',
  PROVEN = 'proven',
  TOLD = 'told',
}

export const everyDate: DateFilter = { group: DateGroup.ALL, kinds: null };
const documentProofs: ReadonlySet<Proof> = new Set([
  Proof.CERTIFICATE,
  Proof.DOCUMENT,
  Proof.ORIGINAL,
]);

export function ancestorFacts(): ReadonlyArray<AncestorFact> {
  return collectFacts().flatMap((fact) =>
    hasFullDate(fact) && isOfAncestor(fact) ? [{ ...fact, trust: dateTrust(fact) }] : [],
  );
}

export function birthdayKey({ person }: UpcomingBirthday): string {
  return [BIRTHDAY_KEY, person.id].join(KEY_SEPARATOR);
}

export function chosenGroup(group: DateGroup): DateFilter {
  return { group, kinds: null };
}

export function chosenKinds(kinds: DateKinds): DateFilter {
  return { group: DateGroup.ANCESTORS, kinds };
}

export function datesOf(now: Date, { group, kinds }: DateFilter): FamilyDates {
  const hasBirthdays = group !== DateGroup.ANCESTORS;
  const hasMemories = group !== DateGroup.BIRTHDAYS;
  const memories = hasMemories ? upcomingMemories(now) : [];
  return {
    birthdays: hasBirthdays ? upcomingBirthdays(now) : [],
    memories: memories.filter((memory) => kinds == null || kinds.includes(memory.kind)),
  };
}

export function isOfToday({ remainingDayCount }: Anniversary): boolean {
  return remainingDayCount === 0;
}

export function knownKinds(now: Date): ReadonlySet<FactKind> {
  return new Set(upcomingMemories(now).map(({ kind }) => kind));
}

export function memoryKey({ kind, people }: Memory): string {
  return [kind, ...people].join(KEY_SEPARATOR);
}

export function todayCount(now: Date): number {
  const { birthdays, memories } = datesOf(now, everyDate);
  const celebrated = memories.filter(
    ({ kind, trust }) => kind !== FactKind.DEATH && trust === DateTrust.PROVEN,
  );
  return [birthdays, celebrated].flat().filter((date) => isOfToday(date)).length;
}

function dateTrust({ kind, people }: Fact): DateTrust {
  const facts = people.map((id) => writtenFact(personOf(id), kind));
  if (facts.some(({ proof }) => proof != null && documentProofs.has(proof))) {
    return DateTrust.PROVEN;
  }
  return facts.some(({ text = '' }) => panelCopy.isToldByFamily(text))
    ? DateTrust.TOLD
    : DateTrust.PROBABLE;
}

function hasFullDate({ day, isApproximate, month }: Fact): boolean {
  return day > 0 && month > 0 && !isApproximate;
}

function isOfAncestor({ people }: Fact): boolean {
  return people.some((id) => personOf(id).isDeceased === true);
}

function memoryOf(fact: AncestorFact, { date, remainingDayCount }: Anniversary): Memory {
  const { day, kind, month, people, place, trust, year } = fact;
  return { date, day, kind, month, people, place, remainingDayCount, trust, year };
}

function upcomingMemories(now: Date): ReadonlyArray<Memory> {
  return ancestorFacts()
    .map((fact) => memoryOf(fact, nextAnniversary(now, fact)))
    .toSorted((one, other) => one.remainingDayCount - other.remainingDayCount);
}

function writtenFact(person: Person, kind: FactKind): WrittenFact {
  switch (kind) {
    case FactKind.BAPTISM:
      return { proof: person.baptismProof, text: person.baptism };
    case FactKind.BIRTH:
      return { proof: person.birthProof, text: person.birth };
    case FactKind.DEATH:
      return { proof: person.deathProof, text: person.death };
    case FactKind.MARRIAGE:
      return { proof: person.marriageProof, text: person.marriage };
  }
}

export type AncestorFact = Fact & FactTrust;

export type DateFilter = { group: DateGroup; kinds: DateKinds };

export type DateKinds = ReadonlyArray<FactKind> | null;

type FactTrust = { trust: DateTrust };

export type FamilyDates = {
  birthdays: ReadonlyArray<UpcomingBirthday>;
  memories: ReadonlyArray<Memory>;
};

export type Memory = Anniversary & MemoryFact;

type MemoryFact = {
  day: number;
  kind: FactKind;
  month: number;
  people: ReadonlyArray<string>;
  place: string;
  trust: DateTrust;
  year: number;
};

type WrittenFact = { proof: Proof | undefined; text: string | undefined };
