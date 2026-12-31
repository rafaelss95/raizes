import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { personOf } from '#source/client/family/family-store';
import { partnerIds } from '#source/client/family/relatives';
import { citationsOf } from '#source/client/questions/document-citations';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { limitTexts } from '#source/client/texts/limit-texts';

export function lifeLimits(id: string): LifeLimits {
  const { baptism, birth, death = '', marriage, name, notes, sources = [] } = personOf(id);
  const citations = citationsOf(id);
  const said = sentencesOf([death, ...notes]);
  const writtenYears = [baptism, birth, marriage].flatMap(
    (text) => exactYear(readFactDate(text)) ?? [],
  );
  const deadYears = citations.flatMap(({ isDeceased, lastYear }) => (isDeceased ? [lastYear] : []));
  const aliveYears = citations.flatMap(({ isPresent, firstYear }) =>
    isPresent ? [firstYear] : [],
  );
  const birthYears = citations.flatMap(({ age, firstYear }) =>
    age == null ? [] : [firstYear - age],
  );
  const indexedYears = sources.flatMap((text) => limitTexts.indexedDeath(text, name) ?? []);
  const deadBy = [
    deadYears,
    indexedYears,
    said.flatMap((text) => limitTexts.deadBy(text) ?? []),
    widowhoodOfPartner(id) ?? [],
  ].flat();
  const alive = [
    aliveYears,
    indexedYears,
    writtenYears,
    said.flatMap((text) => limitTexts.aliveIn(text) ?? []),
  ].flat();
  return {
    aliveIn: alive.length === 0 ? null : Math.max(...alive),
    birthYears,
    deadBy: deadBy.length === 0 ? null : Math.min(...deadBy),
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
  return years.length === 0 ? null : Math.min(...years);
}

function exactYear(date: FactDate | null): number | null {
  return date == null || date.isApproximate ? null : date.year;
}

export type LifeLimits = {
  aliveIn: number | null;
  birthYears: ReadonlyArray<number>;
  deadBy: number | null;
};
