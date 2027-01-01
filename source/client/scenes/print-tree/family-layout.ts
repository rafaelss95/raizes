import type { TiledBlock, TileSizes } from '#source/client/scenes/print-tree/family-tiles';
import type { SpacedRow, Spring } from '#source/client/scenes/print-tree/row-spacing';
import { family } from '#source/client/family/family-store';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { ancestorDepths, parentIds } from '#source/client/family/relatives';
import { familyPlan } from '#source/client/scenes/print-tree/family-plan';
import {
  listOfTile,
  personOfTile,
  tiledBlock,
  tileHeight,
} from '#source/client/scenes/print-tree/family-tiles';
import { spacedRows, stackedLength } from '#source/client/scenes/print-tree/row-spacing';

const BLOCK_SPACE_IN_MILLIMETERS = 10;
const DOUBLE_LINK_SPACE_IN_MILLIMETERS = 3;
const FIRST_ROW_SPACE_IN_MILLIMETERS = 13;
const SCALE_STEP = 0.96;
const SMALLEST_SCALE = 0.5;
const TITLE_BOTTOM = 262;
const TITLE_LEFT = 652;
const nameSizes = { ancestor: [6.2, 6.2, 5.6], other: 4.9, root: 8.2 };
export const familyPaper = { height: 594, left: 34, right: 824, top: 19, width: 841 };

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

export function familyLayout(rootId: string): FamilyLayout {
  const { startPersonId } = family();
  const planRows = familyPlan(startPersonId);
  const levels = planRows.map(({ level }) => level);
  const highest = Math.max(...levels);
  const rowHeight = Math.min(56, (familyPaper.height - familyPaper.top - 24) / planRows.length);
  const topOf = (level: number): number =>
    familyPaper.top + (highest - level) * rowHeight + FIRST_ROW_SPACE_IN_MILLIMETERS;
  const line = ancestorDepths(startPersonId);
  const nameSize = (id: string): number =>
    id === rootId
      ? nameSizes.root
      : (nameSizes.ancestor[line.get(id) ?? Infinity] ?? nameSizes.other);
  const rows = fittingRows(planRows, topOf, { nameSize, scale: 1 });
  const places = placesOf(rows);
  const links = linksOf(places);
  const middles = spacedRows(
    rows.map(({ row }) => row),
    links.map((link) => springOf(link, line)),
  );
  return {
    highest,
    links: links.map((link) =>
      Object.assign(link, {
        fromX: (middles.get(link.parentBlock) ?? 0) + link.parentOffset,
        toX: (middles.get(link.childBlock) ?? 0) + link.childOffset,
      }),
    ),
    rowHeight,
    rows: rows.map(({ blocks, level }) => ({
      blocks: blocks.map((block) => Object.assign(block, { x: middles.get(block.key) ?? 0 })),
      bottom: Math.max(...blocks.flatMap(({ tiles }) => tiles.map(({ tile }) => tileHeight(tile)))),
      level,
      top: topOf(level),
    })),
  };
}

function fittingRows(
  planRows: ReturnType<typeof familyPlan>,
  topOf: (level: number) => number,
  sizes: TileSizes,
): ReadonlyArray<MeasuredRow> {
  const measured = planRows.map(({ blocks, level }): MeasuredRow => {
    const tiled = blocks.map((block) => tiledBlock(block, sizes));
    const items = tiled.map(({ key, width }) => ({
      gap: BLOCK_SPACE_IN_MILLIMETERS * sizes.scale,
      key,
      width,
    }));
    const right = topOf(level) < TITLE_BOTTOM ? TITLE_LEFT : familyPaper.right;
    const low = familyPaper.left + (items.at(0)?.width ?? 0) / 2;
    const high = right - (items.at(-1)?.width ?? 0) / 2;
    return { blocks: tiled, level, row: { high, items, low } };
  });
  const isFitting = measured.every(
    ({ row: { high, items, low } }) => low + stackedLength(items) <= high,
  );
  return isFitting || sizes.scale < SMALLEST_SCALE
    ? measured
    : fittingRows(planRows, topOf, { ...sizes, scale: sizes.scale * SCALE_STEP });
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

function linksOf(places: ReadonlyMap<string, PersonPlace>): ReadonlyArray<PlannedLink> {
  const links = new Map<string, PlannedLink>();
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

function springOf(link: PlannedLink, line: ReadonlyMap<string, number>): Spring {
  const depth = line.get(link.childId);
  const lineWeight = depth != null && depth < 3 ? 2 : 1;
  return {
    from: link.childBlock,
    fromOffset: link.childOffset,
    to: link.parentBlock,
    toOffset: link.parentOffset,
    weight: depth == null ? 0.35 : lineWeight,
  };
}

type BlockPlace = { x: number };

export type FamilyLayout = {
  highest: number;
  links: ReadonlyArray<FamilyLink>;
  rowHeight: number;
  rows: ReadonlyArray<FamilyRow>;
};

export type FamilyLink = LinkEnds & PlannedLink;

export type FamilyRow = {
  blocks: ReadonlyArray<PlacedBlock>;
  bottom: number;
  level: number;
  top: number;
};

type LinkEnds = { fromX: number; toX: number };

type MeasuredRow = { blocks: ReadonlyArray<TiledBlock>; level: number; row: SpacedRow };

type NamedPlace = PersonKey & PersonPlace;

type PersonKey = { id: string };

type PersonPlace = { block: string; kind: PlaceKind; level: number; offset: number; width: number };

type PlacedBlock = BlockPlace & TiledBlock;

type PlannedLink = {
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
