import type { TiledBlock } from '#source/client/scenes/print-tree/family-tiles';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { listOfTile, personOfTile } from '#source/client/scenes/print-tree/family-tiles';

const DOUBLE_LINK_SPACE_IN_MILLIMETERS = 3;

export enum LinkMark {
  FIRM = 'firm',
  LISTED = 'listed',
  WEAK = 'weak',
}

enum PlaceKind {
  LISTED = 'listed',
  LISTED_BELOW = 'listed-below',
  TILE = 'tile',
}

export function familyLinks(rows: ReadonlyArray<MeasuredRow>): ReadonlyArray<FamilyLink> {
  const places = placesOf(rows);
  const links = new Map<string, FamilyLink>();
  for (const [childId, child] of places) {
    const isBelow = child.kind === PlaceKind.LISTED_BELOW;
    const parents = parentIds(childId).flatMap((id) => {
      const place = places.get(id);
      return place == null ? [] : [{ ...place, id }];
    });
    const groups = parentGroups(childId, parents);
    for (const [index, group] of groups.entries()) {
      const aside = (index - (groups.length - 1) / 2) * DOUBLE_LINK_SPACE_IN_MILLIMETERS;
      const [first] = group;
      if (first == null || isBelow) {
        continue;
      }
      const parentKey = group.map(({ id }) => id).join(' ');
      const key = `${parentKey} ${child.block} ${child.offset.toFixed(2)}`;
      links.set(key, {
        childBlock: child.block,
        childId,
        childLevel: child.level,
        childOffset: child.offset + aside,
        mark: linkMark(childId, child, group),
        parentBlock: first.block,
        parentIds: group.map(({ id }) => id),
        parentKey,
        parentLevel: first.level,
        parentOffset: middleOf(group),
      });
    }
  }
  return [...links.values()];
}

function linkMark(
  childId: string,
  { kind }: PersonPlace,
  parents: ReadonlyArray<NamedPlace>,
): LinkMark {
  switch (kind) {
    case PlaceKind.LISTED:
    case PlaceKind.LISTED_BELOW:
      return LinkMark.LISTED;
    case PlaceKind.TILE:
      return parents.some(({ id }) => isWeakLinkBetween(id, childId))
        ? LinkMark.WEAK
        : LinkMark.FIRM;
  }
}

function middleOf(group: ReadonlyArray<PersonPlace>): number {
  const [left, right] = group.toSorted((one, other) => one.offset - other.offset);
  if (left == null) {
    return 0;
  }
  return right == null
    ? left.offset
    : (left.offset + left.width / 2 + right.offset - right.width / 2) / 2;
}

function parentGroups(
  childId: string,
  parents: ReadonlyArray<NamedPlace>,
): ReadonlyArray<ReadonlyArray<NamedPlace>> {
  const [first, second] = parents;
  if (first == null || second == null) {
    return [parents];
  }
  const isSameLevel =
    isWeakLinkBetween(first.id, childId) === isWeakLinkBetween(second.id, childId);
  return isSameLevel && first.block === second.block ? [parents] : [[first], [second]];
}

function placesOf(rows: ReadonlyArray<MeasuredRow>): ReadonlyMap<string, PersonPlace> {
  const places = new Map<string, PersonPlace>();
  const tiles = rows.flatMap(({ blocks, level }) =>
    blocks.flatMap((block) => block.tiles.map((placed) => ({ block: block.key, level, placed }))),
  );
  for (const { block, level, placed } of tiles) {
    const { middle: offset, tile } = placed;
    const place = { block, kind: PlaceKind.TILE, level, offset, width: tile.width };
    const person = personOfTile(tile);
    const list = listOfTile(tile);
    if (person != null) {
      places.set(person.id, place);
    }
    const kind = person == null ? PlaceKind.LISTED : PlaceKind.LISTED_BELOW;
    for (const { id } of list?.entries ?? []) {
      places.set(id, { ...place, kind });
    }
  }
  return places;
}

export type FamilyLink = {
  childBlock: string;
  childId: string;
  childLevel: number;
  childOffset: number;
  mark: LinkMark;
  parentBlock: string;
  parentIds: ReadonlyArray<string>;
  parentKey: string;
  parentLevel: number;
  parentOffset: number;
};

export type MeasuredRow = { blocks: ReadonlyArray<TiledBlock>; bottom: number; level: number };

type NamedPlace = PersonKey & PersonPlace;

type PersonKey = { id: string };

type PersonPlace = { block: string; kind: PlaceKind; level: number; offset: number; width: number };
