import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Period } from '#source/client/questions/period';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { personOf } from '#source/client/family/family-store';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { lifeLimits } from '#source/client/questions/life-limits';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { questionsTexts } from '#source/client/texts/questions-texts';

const APPROXIMATE_YEARS = 2;
const FIRST_CHILD_AGE = 16;
const LAST_CHILD_AGE = 50;
const LONGEST_LIFE = 95;
const MARRIAGE_AGE = 40;
const YEARS_FROM_MARRIAGE_TO_CHILD = 15;
const YEARS_WITHOUT_START = 60;
export const birthPeriod = rememberedByPerson(readBirthPeriod);

export function deathPeriod(id: string): Period | null {
  const { death = '', shortDeath } = personOf(id);
  const date = readFactDate(death, shortDeath);
  if (date != null) {
    return datePeriod(date);
  }
  const { aliveIn, deadBy } = lifeLimits(id);
  const birth = birthPeriod(id);
  const ends = [deadBy ?? [], birth == null ? [] : birth.to + LONGEST_LIFE].flat();
  if (ends.length === 0) {
    return null;
  }
  const to = Math.min(new Date().getFullYear(), ...ends);
  const from = lastSignOf(id, aliveIn) ?? birth?.from ?? to - YEARS_WITHOUT_START;
  return { from: Math.min(from, to), to };
}

export function marriagePeriod(id: string): Period | null {
  const written = writtenWedding(id);
  if (written != null) {
    return written;
  }
  const children = childPeriods(id);
  if (children != null) {
    return { from: children.earliest - YEARS_FROM_MARRIAGE_TO_CHILD, to: children.first };
  }
  const birth = birthPeriod(id);
  if (birth == null) {
    return null;
  }
  const from = birth.from + FIRST_CHILD_AGE;
  const to = Math.min(birth.to + MARRIAGE_AGE, lifeLimits(id).deadBy ?? Infinity);
  return { from: Math.min(from, to), to };
}

function aroundYear(year: number): Period {
  return { from: year - APPROXIMATE_YEARS, to: year + APPROXIMATE_YEARS };
}

function childPeriods(id: string): ChildYears | null {
  const periods = childIds(id).flatMap((child) => birthPeriod(child) ?? []);
  return periods.length === 0
    ? null
    : {
        earliest: Math.min(...periods.map(({ from }) => from)),
        first: Math.min(...periods.map(({ to }) => to)),
        last: Math.max(...periods.map(({ from }) => from)),
      };
}

function datePeriod({ isApproximate, year }: WrittenYear): Period {
  return isApproximate ? aroundYear(year) : { from: year, to: year };
}

function lastSignOf(id: string, aliveIn: number | null): number | null {
  const signs = [childPeriods(id)?.last ?? [], aliveIn ?? []].flat();
  return signs.length === 0 ? null : Math.max(...signs);
}

function readBirthPeriod(id: string): Period | null {
  const { baptism, birth, shortBirth } = personOf(id);
  const date = readFactDate(birth, shortBirth) ?? readFactDate(baptism);
  if (date != null) {
    return datePeriod(date);
  }
  const [, year] = questionsTexts.aroundPattern.exec(birth ?? '') ?? [];
  if (year != null) {
    return aroundYear(numberFrom(year));
  }
  const { birthYears } = lifeLimits(id);
  if (birthYears.length > 0) {
    return {
      from: Math.min(...birthYears) - APPROXIMATE_YEARS,
      to: Math.max(...birthYears) + APPROXIMATE_YEARS,
    };
  }
  const children = childPeriods(id);
  if (children != null) {
    const to = children.first - FIRST_CHILD_AGE;
    return { from: Math.min(to, children.last - LAST_CHILD_AGE), to };
  }
  const wedding = writtenWedding(id);
  return wedding == null
    ? null
    : { from: wedding.from - MARRIAGE_AGE, to: wedding.to - FIRST_CHILD_AGE };
}

function writtenWedding(id: string): Period | null {
  const [date] = [id, ...partnerIds(id)].flatMap(
    (person) => readFactDate(personOf(person).marriage) ?? [],
  );
  return date == null ? null : datePeriod(date);
}

type ChildYears = { earliest: number; first: number; last: number };

type WrittenYear = { isApproximate: boolean; year: number };
