import type { Person } from '#source/client/family/family-types';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { rememberedByFamily } from '#source/client/family/family-memory';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { childIds, isFemale, parentIds, partnerIds } from '#source/client/family/relatives';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';

const PARENT_COUNT = 2;
const DAYS_IN_LONGEST_MONTH = 31;
const DAYS_IN_LONGEST_YEAR = 372;
const PARTNER_ABSENT = 'none';
const couplesByPerson = rememberedByFamily(() => {
  const couples = new Map<string, Couple>();
  for (const { id } of family().people) {
    for (const couple of [parentsOf(id) ?? [], unionsOf(id)].flat()) {
      couples.set(couple.value, couple);
    }
  }
  const byPerson = new Map<string, Couple[]>();
  for (const couple of couples.values()) {
    for (const id of couple.ids) {
      byPerson.set(id, [byPerson.get(id) ?? [], couple].flat());
    }
  }
  return byPerson;
});

export function allCouples(): ReadonlyArray<Couple> {
  return [...new Set([...couplesByPerson().values()].flat())];
}

export function childrenOfCouple({ ids }: Couple): ReadonlyArray<string> {
  const [first = '', second = null] = ids;
  const children = childIds(first).filter((id) =>
    second == null ? parentIds(id).length < PARENT_COUNT : parentIds(id).includes(second),
  );
  return inBirthOrder(children);
}

export function coupleIn(value: string): Couple | null {
  const [first = '', second = null] = value.split(VALUE_SEPARATOR);
  if (!isKnownPerson(first)) {
    return null;
  }
  const couples = couplesOf(first);
  if (second == null) {
    return couples.at(0) ?? parentsOf(first);
  }
  return (
    couples.find(({ ids }) =>
      second === PARTNER_ABSENT
        ? ids.length < PARENT_COUNT
        : ids.includes(second) && first !== second,
    ) ?? null
  );
}

export function couplesOf(id: string): ReadonlyArray<Couple> {
  return couplesByPerson().get(id) ?? [];
}

export function inBirthOrder(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  const births = ids.flatMap((id) => {
    const moment = birthMoment(personOf(id));
    return moment == null ? [] : [{ id, moment }];
  });
  const sortedIds = births.toSorted((one, other) => one.moment - other.moment).map(({ id }) => id);
  const datedIds = new Set(sortedIds);
  return [sortedIds, ids.filter((id) => !datedIds.has(id))].flat();
}

export function parentsOf(id: string): Couple | null {
  const ids = parentIds(id);
  return ids.length === 0 ? null : coupleOf(ids);
}

function birthMoment({ baptism, birth, shortBirth }: Person): number | null {
  const date = readFactDate(birth, shortBirth) ?? readFactDate(baptism);
  return date == null
    ? null
    : date.year * DAYS_IN_LONGEST_YEAR + date.month * DAYS_IN_LONGEST_MONTH + date.day;
}

function coupleOf(ids: ReadonlyArray<string>): Couple {
  const value = [ids, ids.length < PARENT_COUNT ? PARTNER_ABSENT : []].flat().join(VALUE_SEPARATOR);
  return { ids, value };
}

function unionsOf(id: string): ReadonlyArray<Couple> {
  return partnerIds(id).map((partnerId) => {
    const shared = childIds(id).find((childId) => parentIds(childId).includes(partnerId));
    const parents = shared == null ? null : parentsOf(shared);
    const orderedIds = [id, partnerId].toSorted(
      (one, other) => Number(isFemale(one)) - Number(isFemale(other)) || one.localeCompare(other),
    );
    return parents ?? coupleOf(orderedIds);
  });
}

export type Couple = { ids: ReadonlyArray<string>; value: string };
