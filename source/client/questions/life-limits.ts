import type { FactDate } from '#source/client/family/fact-dates';
import { readFactDate } from '#source/client/family/fact-dates';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { personOf } from '#source/client/family/family-store';
import { partnerIds } from '#source/client/family/relatives';
import { citationsOf, isDeadIn, isPresentIn } from '#source/client/questions/document-citations';
import { limitTexts } from '#source/client/texts/limit-texts';
import { greatest, least } from '#source/domain/extremes';

export const lifeLimits = rememberedByPerson(readLifeLimits);

function readLifeLimits(id: string): LifeLimits {
  const { baptism, birth, death = '', marriage, name, notes, sources = [] } = personOf(id);
  const citations = citationsOf(id);
  const sentences = sentencesOf([death, ...notes]);
  const writtenYears = [baptism, birth, marriage].flatMap(
    (text) => exactYear(readFactDate(text)) ?? [],
  );
  const deadYears = citations.flatMap((each) => (isDeadIn(each) ? [each.lastYear] : []));
  const aliveYears = citations.flatMap((each) => (isPresentIn(each) ? [each.firstYear] : []));
  const birthYears = citations.flatMap(({ age, firstYear }) =>
    age == null ? [] : [firstYear - age],
  );
  const indexedYears = sources.flatMap((text) => limitTexts.indexedDeath(text, name) ?? []);
  const deathYears = [
    deadYears,
    indexedYears,
    sentences.flatMap((text) => limitTexts.deadBy(text) ?? []),
    widowhoodOfPartner(id) ?? [],
  ].flat();
  const livingYears = [
    aliveYears,
    indexedYears,
    writtenYears,
    sentences.flatMap((text) => limitTexts.aliveIn(text) ?? []),
  ].flat();
  return {
    aliveIn: livingYears.length === 0 ? null : greatest(livingYears),
    birthYears,
    deadBy: deathYears.length === 0 ? null : least(deathYears),
  };
}

function sentencesOf(texts: ReadonlyArray<string>): ReadonlyArray<string> {
  return texts.flatMap((text) => limitTexts.sentences(text));
}

function widowhoodOfPartner(id: string): number | null {
  const [partner, ...others] = partnerIds(id);
  if (partner == null || others.length > 0 || partnerIds(partner).length > 1) {
    return null;
  }
  const years = sentencesOf(personOf(partner).notes).flatMap(
    (text) => limitTexts.widowedBy(text) ?? [],
  );
  return years.length === 0 ? null : least(years);
}

function exactYear(date: FactDate | null): number | null {
  return date == null || date.isApproximate ? null : date.year;
}

export type LifeLimits = {
  aliveIn: number | null;
  birthYears: ReadonlyArray<number>;
  deadBy: number | null;
};
