import { family, personOf } from '#source/client/family/family-store';
import {
  ancestorDepths,
  childIds,
  coupleIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { ancestorCouples, coupleKey } from '#source/client/scenes/print-tree/ancestor-couples';

const FEWEST_LISTED = 3;

export enum PlanItemKind {
  LIST = 'list',
  PERSON = 'person',
}

export enum ListKind {
  CHILDREN = 'children',
  SIBLINGS = 'siblings',
}

enum Direction {
  LEFT = 'left',
  RIGHT = 'right',
}

const opposites = {
  [Direction.LEFT]: Direction.RIGHT,
  [Direction.RIGHT]: Direction.LEFT,
} satisfies Record<Direction, Direction>;

export function familyPlan(
  startId: string,
  isShown: (id: string) => boolean,
): ReadonlyArray<PlanRow> {
  return new FamilyPlan(startId, isShown).rows();
}

class FamilyPlan {
  readonly #couples: ReturnType<typeof ancestorCouples>;
  readonly #isShown: (id: string) => boolean;
  readonly #levels = new Map<string, number>();
  readonly #line: ReadonlyMap<string, number>;
  readonly #relativeCounts = new Map<string, number>();
  readonly #rows = new Map<number, PlanBlock[]>();
  readonly #startId: string;

  constructor(startId: string, isShown: (id: string) => boolean) {
    this.#isShown = isShown;
    this.#couples = ancestorCouples(startId);
    this.#line = ancestorDepths(startId);
    this.#startId = startId;
  }

  rows(): ReadonlyArray<PlanRow> {
    this.#placeStart();
    this.#placeOthers();
    return [...this.#rows.entries()]
      .map(([level, blocks]) => ({ blocks, level }))
      .toSorted((one, other) => one.level - other.level);
  }

  #add(level: number, items: ReadonlyArray<PlanItem>): void {
    if (items.length === 0) {
      return;
    }
    const row = this.#rows.get(level) ?? [];
    row.push({ items, key: `${level} ${row.length}` });
    this.#rows.set(level, row);
    for (const id of items.flatMap((item) => idsOf(item))) {
      this.#levels.set(id, level);
    }
  }

  #addCouple(level: number, childId: string, isTurned: boolean): void {
    const parents = this.#parentsOf(childId, isTurned);
    const [first, last] = [parents.at(0), parents.at(-1)];
    const before = first == null ? [] : this.#openPartners(first);
    const after = last == null || last === first ? [] : this.#openPartners(last);
    this.#add(level, personItems([before, parents, after].flat()));
  }

  #addFamily(id: string, level: number, { direction, isInner }: LinePlace): void {
    if (this.#levels.has(id)) {
      return;
    }
    const partners = this.#openPartners(id);
    const members = [partners.slice(1), id, partners.slice(0, 1)].flat();
    const children = [...new Set(members.flatMap((member) => childIds(member)))];
    const { alone, families } = this.#sorted(children);
    const isBelow = isInner && families.length === 0 && alone.length > 0;
    const items = members.flatMap((member): ReadonlyArray<PlanItem> => {
      if (member !== id) {
        return [personItems([member]), this.#siblingItems(member)].flat();
      }
      const below = listOf(alone, ListKind.CHILDREN, id);
      const person = { id, kind: PlanItemKind.PERSON } as const;
      return [isBelow ? { ...person, below } : person];
    });
    inOrder(direction, [
      (): void => this.#addInLaws(families, level),
      (): void => this.#add(level, items),
    ]);
    for (const group of isBelow ? [] : byCouple(alone)) {
      this.#add(level - 1, itemsFor(group, ListKind.CHILDREN, id));
    }
    for (const child of families) {
      this.#addFamily(child, level - 1, { direction, isInner: false });
    }
  }

  #addInLaws(ids: ReadonlyArray<string>, level: number): void {
    for (const id of ids.filter((sibling) => !this.#levels.has(sibling))) {
      for (const partner of this.#openPartners(id)) {
        this.#add(level, personItems(parentIds(partner).filter((parent) => this.#isOpen(parent))));
      }
    }
  }

  #addSiblings(id: string, level: number, place: LinePlace): void {
    const { alone, families } = this.#siblingsOf(id);
    inOrder(place.direction, [
      (): void => {
        for (const sibling of families) {
          this.#addFamily(sibling, level, place);
        }
      },
      (): void => {
        for (const group of byCouple(alone)) {
          this.#add(level, itemsFor(group, ListKind.SIBLINGS, id));
        }
      },
    ]);
  }

  #isAlone(id: string): boolean {
    return [partnerIds(id), childIds(id)].flat().every((relative) => !this.#isShown(relative));
  }

  #isOpen(id: string): boolean {
    return this.#isShown(id) && !this.#levels.has(id) && !this.#line.has(id);
  }

  #openPartners(id: string): ReadonlyArray<string> {
    return coupleIds(id).filter((partner) => this.#isOpen(partner));
  }

  #parentsOf(childId: string, isTurned: boolean): ReadonlyArray<string> {
    const parents = this.#couples.ordered(childId).filter((id) => this.#isShown(id));
    const isFixed = this.#couples.isFixed(childId);
    return isTurned && !isFixed ? parents.toReversed() : parents;
  }

  #placeLine(id: string, level: number, place: LinePlace): void {
    const parents = parentIds(id).filter((parent) => this.#isShown(parent));
    const isRepeated = parents.some((parent) => this.#levels.has(parent));
    if (parents.length === 0 || isRepeated) {
      this.#addSiblings(id, level, place);
      return;
    }
    const { direction } = place;
    const isTurned = this.#shouldTurn(id, direction);
    const [outer, inner] = inwardFrom(direction, this.#parentsOf(id, isTurned));
    const { families } = this.#siblingsOf(id);
    inOrder(direction, [
      (): void => this.#placeParent(outer, level + 1, place),
      (): void => this.#addInLaws(families, level + 1),
      (): void => this.#addCouple(level + 1, id, isTurned),
      (): void => {
        const innerPlace = { direction: opposites[direction], isInner: true };
        this.#placeParent(inner, level + 1, innerPlace);
      },
      (): void => this.#addSiblings(id, level, place),
    ]);
  }

  #placeOthers(): void {
    const missing = family().people.filter(({ id }) => this.#isShown(id) && !this.#levels.has(id));
    const levels = missing.map(({ id }) => this.#nearLevel(id));
    const found = levels.findIndex((level) => level != null);
    const [first] = missing;
    const person = missing[found] ?? first;
    if (person == null) {
      return;
    }
    const level = levels[found] ?? 0;
    this.#add(level, personItems([person.id, ...this.#openPartners(person.id)]));
    this.#placeOthers();
  }

  #nearLevel(id: string): number | null {
    const near = [
      childIds(id).map((child) => ({ relative: child, step: 1 })),
      parentIds(id).map((parent) => ({ relative: parent, step: -1 })),
      partnerIds(id).map((partner) => ({ relative: partner, step: 0 })),
      siblingsWithoutParents(id).map((sibling) => ({ relative: sibling, step: 0 })),
    ].flat();
    for (const { relative, step } of near) {
      const level = this.#levels.get(relative);
      if (level != null) {
        return level + step;
      }
    }
    return null;
  }

  #placeParent(id: string | undefined, level: number, place: LinePlace): void {
    if (id != null) {
      this.#placeLine(id, level, place);
    }
  }

  #placeStart(): void {
    const id = this.#startId;
    const [left, right] = this.#parentsOf(id, false);
    const { families } = this.#siblingsOf(id);
    const partners = this.#openPartners(id);
    this.#placeParent(left, 1, { direction: Direction.LEFT, isInner: false });
    this.#addInLaws(families, 1);
    this.#addCouple(1, id, false);
    this.#addSiblings(id, 0, { direction: Direction.LEFT, isInner: false });
    this.#add(0, personItems([id, ...partners]));
    for (const partner of partners) {
      this.#add(1, personItems(parentIds(partner).filter((parent) => this.#isOpen(parent))));
    }
    for (const child of childIds(id)) {
      this.#addFamily(child, -1, { direction: Direction.RIGHT, isInner: false });
    }
    this.#placeParent(right, 1, { direction: Direction.RIGHT, isInner: false });
  }

  #relativeCount(id: string): number {
    const known = this.#relativeCounts.get(id);
    if (known != null) {
      return known;
    }
    const { alone, families } = this.#siblingsOf(id);
    let count = families.length * 3 + alone.length;
    for (const parent of parentIds(id)) {
      count += this.#relativeCount(parent);
    }
    this.#relativeCounts.set(id, count);
    return count;
  }

  #shouldTurn(childId: string, direction: Direction): boolean {
    const [first, second] = this.#couples.ordered(childId);
    if (first == null || second == null) {
      return false;
    }
    const [outer = first, inner = second] = inwardFrom(direction, [first, second]);
    return this.#relativeCount(outer) < this.#relativeCount(inner);
  }

  #siblingItems(id: string): ReadonlyArray<PlanItem> {
    const { alone } = this.#siblingsOf(id);
    return byCouple(alone).flatMap((group) => itemsFor(group, ListKind.SIBLINGS, id));
  }

  #siblingsOf(id: string): SortedRelatives {
    const siblings = new Set(
      [parentIds(id).flatMap((parent) => childIds(parent)), siblingsWithoutParents(id)].flat(),
    );
    siblings.delete(id);
    return this.#sorted([...siblings]);
  }

  #sorted(ids: ReadonlyArray<string>): SortedRelatives {
    const open = ids.filter((id) => this.#isOpen(id));
    return {
      alone: open.filter((id) => this.#isAlone(id)),
      families: open.filter((id) => !this.#isAlone(id)),
    };
  }
}

function idsOf(item: PlanItem): ReadonlyArray<string> {
  switch (item.kind) {
    case PlanItemKind.LIST:
      return item.ids;
    case PlanItemKind.PERSON:
      return [item.id, item.below?.ids ?? []].flat();
  }
}

function byCouple(ids: ReadonlyArray<string>): ReadonlyArray<ReadonlyArray<string>> {
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const { familyParent = '', strongerParent } = personOf(id);
    const key = [coupleKey(id), familyParent, strongerParent?.id ?? ''].join(' ');
    const group = groups.get(key) ?? [];
    group.push(id);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function inOrder(direction: Direction, steps: ReadonlyArray<() => void>): void {
  for (const step of inwardFrom(direction, steps)) {
    step();
  }
}

function inwardFrom<T>(direction: Direction, items: ReadonlyArray<T>): ReadonlyArray<T> {
  switch (direction) {
    case Direction.LEFT:
      return items;
    case Direction.RIGHT:
      return items.toReversed();
  }
}

function itemsFor(
  ids: ReadonlyArray<string>,
  list: ListKind,
  ownerId: string,
): ReadonlyArray<PlanItem> {
  return ids.length < FEWEST_LISTED ? personItems(ids) : [listOf(ids, list, ownerId)];
}

function listOf(ids: ReadonlyArray<string>, list: ListKind, ownerId: string): PlanList {
  return { ids, kind: PlanItemKind.LIST, list, ownerId };
}

function personItems(ids: ReadonlyArray<string>): ReadonlyArray<PlanPerson> {
  return ids.map((id) => ({ id, kind: PlanItemKind.PERSON }));
}

type LinePlace = { direction: Direction; isInner: boolean };

export type PlanBlock = { items: ReadonlyArray<PlanItem>; key: string };

export type PlanItem = PlanList | PlanPerson;

export type PlanList = {
  ids: ReadonlyArray<string>;
  kind: PlanItemKind.LIST;
  list: ListKind;
  ownerId: string;
};

export type PlanPerson = { below?: PlanList; id: string; kind: PlanItemKind.PERSON };

export type PlanRow = { blocks: ReadonlyArray<PlanBlock>; level: number };

type SortedRelatives = { alone: ReadonlyArray<string>; families: ReadonlyArray<string> };
