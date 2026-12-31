import type { StoredPerson } from '#source/family-file/stored-family';
import { groupedBy } from '#source/client/family/grouped';
import { birthCard } from '#source/family-file/written-cards';

const DATE_PATTERN = /(?:(?<day>\d\d)\/)?(?:(?<month>\d\d)\/)?(?<year>\d{4})/u;
const START_GENERATION = 1;

export function ancestorIds(
  people: ReadonlyArray<StoredPerson>,
  startId: string,
): ReadonlySet<string> {
  const byId = new Map(people.map((person) => [person.id, person]));
  const reached = new Set([startId]);
  for (const id of reached) {
    for (const parentId of parentIdsOf(byId.get(id))) {
      reached.add(parentId);
    }
  }
  return reached;
}

export function childrenByParent(
  people: ReadonlyArray<StoredPerson>,
): ReadonlyMap<string, ReadonlyArray<string>> {
  const links = people.flatMap((child) =>
    parentIdsOf(child).map((parentId) => ({ child, parentId })),
  );
  return new Map(
    [...groupedBy(links, ({ parentId }) => parentId)].map(([parentId, ofParent]) => [
      parentId,
      inBirthOrder(ofParent.map(({ child }) => child)),
    ]),
  );
}

export function generationsFrom(
  people: ReadonlyArray<StoredPerson>,
  startId: string,
): ReadonlyMap<string, number> {
  const links = groupedBy(
    people.flatMap((person) => linksOf(person)),
    ({ from }) => from,
  );
  const generations = new Map([[startId, START_GENERATION]]);
  for (const [current, generation] of generations) {
    for (const { step, to } of links.get(current) ?? []) {
      if (generations.has(to)) {
        continue;
      }
      generations.set(to, generation + step);
    }
  }
  return generations;
}

function birthMoment(person: StoredPerson): string | null {
  const { day = '00', month = '00', year } = DATE_PATTERN.exec(birthCard(person))?.groups ?? {};
  return year == null ? null : [year, month, day].join('-');
}

function inBirthOrder(siblings: ReadonlyArray<StoredPerson>): ReadonlyArray<string> {
  const dated = siblings
    .flatMap((person) => {
      const moment = birthMoment(person);
      return moment == null ? [] : [{ id: person.id, moment }];
    })
    .toSorted((one, other) => one.moment.localeCompare(other.moment));
  return siblings.flatMap((person) =>
    birthMoment(person) == null ? [person.id] : (dated.shift()?.id ?? []),
  );
}

function linksOf(person: StoredPerson): ReadonlyArray<GenerationLink> {
  const { id, relationships, siblings = [] } = person;
  const partners = relationships.flatMap(({ partnerId }) => partnerId ?? []);
  return [
    parentIdsOf(person).map((to) => ({ from: id, step: 1, to })),
    [partners, siblings].flat().map((to) => ({ from: id, step: 0, to })),
  ]
    .flat()
    .flatMap((link) => [link, { from: link.to, step: -link.step, to: link.from }]);
}

function parentIdsOf(person: StoredPerson | undefined): ReadonlyArray<string> {
  return [...new Set([person?.father, person?.mother].filter((id) => id != null))];
}

type GenerationLink = { from: string; step: number; to: string };
