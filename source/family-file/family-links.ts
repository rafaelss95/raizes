import type { StoredPerson } from '#source/family-file/stored-family';
import { inBirthOrder } from '#source/client/family/birth-order';
import { groupedBy } from '#source/client/family/grouped';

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
      inBirthOrder(ofParent.map(({ child }) => child)).map(({ id }) => id),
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
