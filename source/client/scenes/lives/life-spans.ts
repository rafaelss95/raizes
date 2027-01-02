import type { FamilySide, Person } from '#source/client/family/family-types';
import { brazilianToday } from '#source/client/family-dates/brazilian-day';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { familySide } from '#source/client/family/family-side';
import { family, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { writtenMomentOf } from '#source/client/family/life-events';
import { ancestorDepths, childIds, isFemale } from '#source/client/family/relatives';
import { MomentLimit } from '#source/client/family/written-moment';
import { greatest, least } from '#source/domain/extremes';

const startFacts = [LifeFact.BIRTH, LifeFact.BAPTISM];
const laterFacts = [LifeFact.MARRIAGE, LifeFact.LATER_MARRIAGE, LifeFact.DEATH, LifeFact.BURIAL];
export const lifeSpans = rememberedByPerson((centerId): ReadonlyArray<LifeSpan> => {
  const depths = ancestorDepths(centerId);
  const spans = family()
    .people.flatMap((person) => {
      const years = sureYears(person);
      return years.length === 0
        ? []
        : [
            {
              depth: depths.get(person.id) ?? null,
              from: least(years),
              id: person.id,
              side: familySide(person.id, centerId),
              to: greatest(years),
            },
          ];
    })
    .toSorted((one, other) => one.from - other.from || one.to - other.to);
  const firstLine = spans.findIndex(({ from, to }) => to > from);
  return spans.slice(Math.max(firstLine, 0));
});

export function aliveIn(spans: ReadonlyArray<LifeSpan>, year: number): ReadonlyArray<LifeSpan> {
  return spans.filter(({ from, to }) => from <= year && to >= year);
}

export function currentYear(): number {
  return brazilianToday().getFullYear();
}

function bornBy(person: Person): ReadonlyArray<number> {
  return startFacts.flatMap((fact) => {
    const moment = writtenMomentOf(person, fact);
    return moment == null || moment.limit === MomentLimit.AFTER ? [] : [moment.end.year];
  });
}

function bornOn(person: Person): ReadonlyArray<number> {
  return [writtenMomentOf(person, LifeFact.BIRTH)].flatMap((moment) =>
    moment == null || moment.limit !== MomentLimit.EXACT ? [] : [moment.start.year],
  );
}

function seenAlive(person: Person): ReadonlyArray<number> {
  return laterFacts.flatMap((fact) => {
    const moment = writtenMomentOf(person, fact);
    return moment == null || moment.limit === MomentLimit.BEFORE ? [] : [moment.start.year];
  });
}

function sureYears(person: Person): ReadonlyArray<number> {
  const births = bornBy(person);
  if (person.isDeceased !== true) {
    return births.length === 0 ? [] : [...births, currentYear()];
  }
  const ofChildren = isFemale(person.id)
    ? childIds(person.id).flatMap((id) => bornOn(personOf(id)))
    : [];
  return [births, seenAlive(person), ofChildren].flat();
}

type LifeOwner = { depth: number | null; id: string; side: FamilySide | null };

export type LifeSpan = LifeOwner & LifeYears;

type LifeYears = { from: number; to: number };
