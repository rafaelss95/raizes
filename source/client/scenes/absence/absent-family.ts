import { currentStartPersonId } from '#source/client/app/start-person';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { findPerson } from '#source/client/family/family-store';
import { childIds, descendantDepths } from '#source/client/family/relatives';
import { nearestToPersonId } from '#source/client/family/viewer-family';

export const absentGenerations = rememberedByPerson((id): ReadonlyArray<AbsentGeneration> => {
  const unplacedIds = new Set(descendantDepths(id).keys());
  unplacedIds.delete(id);
  const generations: AbsentGeneration[] = [[{ id, parentId: null }]];
  for (const people of generations) {
    const children = childrenOf(people, unplacedIds);
    if (children.length > 0) {
      generations.push(children);
    }
  }
  return generations;
});

export function absencePath(id: string): ReadonlyArray<string> {
  const people = new Map(
    absentGenerations(id)
      .flat()
      .map((person) => [person.id, person]),
  );
  const first = people.get(watcherId());
  const path = first == null ? [] : [first];
  for (const { parentId } of path) {
    const parent = parentId == null ? null : people.get(parentId);
    if (parent != null) {
      path.push(parent);
    }
  }
  return path.map((person) => person.id);
}

export function canBeAbsent(id: string): boolean {
  return findPerson(id)?.isDeceased === true && childIds(id).length > 0;
}

export function watcherId(): string {
  return nearestToPersonId() ?? currentStartPersonId();
}

function childrenOf(people: AbsentGeneration, unplacedIds: Set<string>): AbsentGeneration {
  return people.flatMap(({ id: parentId }) =>
    childIds(parentId).flatMap((childId) =>
      unplacedIds.delete(childId) ? [{ id: childId, parentId }] : [],
    ),
  );
}

export type AbsentGeneration = ReadonlyArray<AbsentPerson>;

type AbsentPerson = { id: string; parentId: string | null };
