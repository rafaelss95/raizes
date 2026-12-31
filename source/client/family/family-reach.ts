import type { Family, Person } from '#source/client/family/family-types';

export function ancestorsIn(family: Family): ReadonlySet<string> {
  return withParents(tiesOf(family), family.startPersonId);
}

export function leavingIds(before: Family, after: Family): ReadonlySet<string> {
  const oldTies = tiesOf(before);
  const newTies = tiesOf(after);
  const { startPersonId } = before;
  const newKin = bloodKin(newTies, startPersonId);
  const lostKin = new Set(
    [...bloodKin(oldTies, startPersonId)].filter((personId) => !newKin.has(personId)),
  );
  const kept = reachedFrom(newTies, startPersonId, lostKin);
  const reached = reachedFrom(oldTies, startPersonId, new Set());
  return new Set([...reached].filter((personId) => !kept.has(personId)));
}

export function loosePeople(family: Family): ReadonlyArray<Person> {
  const reached = reachedFrom(tiesOf(family), family.startPersonId, new Set());
  return family.people.filter(({ id }) => !reached.has(id));
}

function bloodKin(ties: TiesByPerson, startId: string): ReadonlySet<string> {
  const kin = withParents(ties, startId);
  for (const id of new Set(kin)) {
    addAll(kin, ties.get(id)?.siblings ?? []);
  }
  for (const id of kin) {
    addAll(kin, ties.get(id)?.children ?? []);
  }
  return kin;
}

function addAll(ids: Set<string>, others: Iterable<string>): void {
  for (const id of others) {
    ids.add(id);
  }
}

function freshTies(): Ties {
  return { children: new Set(), parents: new Set(), partners: new Set(), siblings: new Set() };
}

function reachedFrom(
  ties: TiesByPerson,
  startId: string,
  lostKin: ReadonlySet<string>,
): ReadonlySet<string> {
  const crossed = new Set([startId]);
  const reached = new Set([startId]);
  for (const id of crossed) {
    const { children, parents, partners, siblings } = ties.get(id) ?? freshTies();
    addAll(crossed, children);
    addAll(crossed, siblings);
    for (const beside of [parents, partners]) {
      addAll(reached, beside);
      addAll(
        crossed,
        [...beside].filter((other) => !lostKin.has(other)),
      );
    }
  }
  addAll(reached, crossed);
  return reached;
}

function tiesOf({ people }: Family): TiesByPerson {
  const ties = new Map(people.map(({ id }): readonly [string, Ties] => [id, freshTies()]));
  const tie = (one: string, oneSide: keyof Ties, other: string, otherSide: keyof Ties): void => {
    const oneTies = ties.get(one);
    const otherTies = ties.get(other);
    if (oneTies != null && otherTies != null) {
      oneTies[oneSide].add(other);
      otherTies[otherSide].add(one);
    }
  };
  for (const { father = '', id, mother = '', relationships, siblings = [] } of people) {
    for (const parentId of [father, mother]) {
      tie(id, 'parents', parentId, 'children');
    }
    for (const { partnerId = '' } of relationships) {
      tie(id, 'partners', partnerId, 'partners');
    }
    for (const siblingId of siblings) {
      tie(id, 'siblings', siblingId, 'siblings');
    }
  }
  return ties;
}

function withParents(ties: TiesByPerson, startId: string): Set<string> {
  const reached = new Set([startId]);
  for (const id of reached) {
    addAll(reached, ties.get(id)?.parents ?? []);
  }
  return reached;
}

type Ties = {
  children: Set<string>;
  parents: Set<string>;
  partners: Set<string>;
  siblings: Set<string>;
};

type TiesByPerson = ReadonlyMap<string, Ties>;
