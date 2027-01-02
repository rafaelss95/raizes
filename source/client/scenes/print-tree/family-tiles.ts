import type {
  PlanBlock,
  PlanItem,
  PlanList,
  PlanPerson,
} from '#source/client/scenes/print-tree/family-plan';
import { isWeakLevel, parentageLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { isFemale } from '#source/client/family/relatives';
import { UnionKind, unionKind } from '#source/client/family/union-kind';
import { ListKind, PlanItemKind } from '#source/client/scenes/print-tree/family-plan';
import { LetterStyle, textWidth } from '#source/client/scenes/print-tree/letter-outlines';
import {
  posterDates,
  posterName,
  wrappedLines,
} from '#source/client/scenes/print-tree/print-names';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { printTexts } from '#source/client/texts/print-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { greatest } from '#source/domain/extremes';

const COLUMN_SPACE_IN_MILLIMETERS = 5;
const LONGEST_COLUMN = 4;
const gapsBefore = { [PlanItemKind.LIST]: 9, [PlanItemKind.PERSON]: 6.5 } satisfies Record<
  PlanItemKind,
  number
>;
export const listSizes = { date: 3.1, first: 8, line: 4.75, name: 4, title: 3.7 };
export const unionWordSizes = { margin: 1.5, name: 3.1 };
export const DATE_SCALE = 0.74;
export const NAME_LINE = 1.03;
const listTitles = {
  [ListKind.CHILDREN]: printTexts.childrenOf,
  [ListKind.SIBLINGS]: printTexts.siblingsOf,
} satisfies Record<ListKind, (firstName: string, isEveryoneFemale: boolean) => string>;

export function listHeight({ entries, scale }: ListTile): number {
  const lines = Math.max(0, greatest(entries.map(({ line }) => line)));
  return (listSizes.first + lines * listSizes.line + 1.5) * scale;
}

export function tiledBlock({ items, key }: PlanBlock, sizes: TileSizes): TiledBlock {
  const tiles: PlacedTile[] = [];
  let width = 0;
  for (const [index, item] of items.entries()) {
    const tile = tileOf(item, sizes);
    width += index === 0 ? 0 : gapBetween(items[index - 1], item) * sizes.scale;
    tiles.push({ middle: width + tile.width / 2, tile });
    width += tile.width;
  }
  return {
    key,
    tiles: tiles.map(({ middle, tile }) => ({ middle: middle - width / 2, tile })),
    width,
  };
}

export function listOfTile(tile: FamilyTile): ListTile | null {
  switch (tile.kind) {
    case PlanItemKind.LIST:
      return tile;
    case PlanItemKind.PERSON:
      return tile.below;
  }
}

export function personOfTile(tile: FamilyTile): PersonTile | null {
  switch (tile.kind) {
    case PlanItemKind.LIST:
      return null;
    case PlanItemKind.PERSON:
      return tile;
  }
}

export function tileHeight(tile: FamilyTile): number {
  switch (tile.kind) {
    case PlanItemKind.LIST:
      return listHeight(tile);
    case PlanItemKind.PERSON:
      return personHeight(tile);
  }
}

function gapBetween(before: PlanItem | undefined, { kind, ...item }: PlanItem): number {
  const isSeparated =
    before?.kind === PlanItemKind.PERSON &&
    'id' in item &&
    unionKind(before.id, item.id) === UnionKind.SEPARATED;
  const word = { size: unionWordSizes.name, style: LetterStyle.ITALIC };
  return isSeparated
    ? textWidth(treeCopy.separatedSign, word) + unionWordSizes.margin * 2
    : gapsBefore[kind];
}

function personHeight({ below, dates, lines, size }: PersonTile): number {
  const own = lines.length * size * NAME_LINE + (dates.length === 0 ? 0 : size * 0.95);
  return own + (below == null ? 0 : listHeight(below) + 1);
}

function listTile({ ids, list, ownerId }: PlanList, scale: number): ListTile {
  const columnCount = Math.ceil(ids.length / LONGEST_COLUMN);
  const lineCount = Math.ceil(ids.length / columnCount);
  const entries: ListEntry[] = [];
  let left = 0;
  for (let column = 0; column < columnCount; column += 1) {
    let widest = 0;
    for (const [line, id] of ids.slice(column * lineCount, (column + 1) * lineCount).entries()) {
      const name = posterName(id);
      const dates = [posterDates(id), weakWords(id)].filter((part) => part.length > 0).join(' · ');
      const nameWidth = textWidth(name, {
        size: listSizes.name * scale,
        style: LetterStyle.REGULAR,
      });
      const dateWidth = textWidth(dates, {
        size: listSizes.date * scale,
        style: LetterStyle.ITALIC,
      });
      const dateLeft = left + nameWidth + 1.3 * scale;
      entries.push({ dateLeft, dates, id, left, line, name });
      widest = Math.max(widest, nameWidth + (dates.length === 0 ? 0 : dateWidth + 1.3 * scale));
    }
    left += widest + COLUMN_SPACE_IN_MILLIMETERS * scale;
  }
  const isEveryoneFemale = ids.every((id) => isFemale(id));
  const title = listTitles[list](firstName(ownerId), isEveryoneFemale);
  const titleWidth = textWidth(title, { size: listSizes.title * scale, style: LetterStyle.ITALIC });
  const width = Math.max(left - COLUMN_SPACE_IN_MILLIMETERS * scale, titleWidth);
  return { entries, kind: PlanItemKind.LIST, scale, title, width };
}

function personTile({ below, id }: PlanPerson, { nameSize, scale }: TileSizes): PersonTile {
  const size = nameSize(id) * scale;
  const style = { size, style: LetterStyle.REGULAR };
  const dates = posterDates(id);
  const { lines, width } = wrappedLines(posterName(id), style, { lineCount: 2, width: 22 * scale });
  const dateWidth = textWidth(dates, { size: size * DATE_SCALE, style: LetterStyle.ITALIC });
  const list = below == null ? null : listTile(below, scale);
  return {
    below: list,
    dates,
    id,
    kind: PlanItemKind.PERSON,
    lines,
    scale,
    size,
    width: Math.max(width, dateWidth, list?.width ?? 0),
  };
}

function tileOf(item: PlanItem, sizes: TileSizes): FamilyTile {
  switch (item.kind) {
    case PlanItemKind.LIST:
      return listTile(item, sizes.scale);
    case PlanItemKind.PERSON:
      return personTile(item, sizes);
  }
}

function weakWords(id: string): string {
  const level = parentageLevel(id);
  return isWeakLevel(level) ? confidenceTexts.levels[level].toLowerCase() : '';
}

type FamilyTile = ListTile | PersonTile;

type ListEntry = {
  dateLeft: number;
  dates: string;
  id: string;
  left: number;
  line: number;
  name: string;
};

export type ListTile = {
  entries: ReadonlyArray<ListEntry>;
  kind: PlanItemKind.LIST;
  scale: number;
  title: string;
  width: number;
};

export type PersonTile = {
  below: ListTile | null;
  dates: string;
  id: string;
  kind: PlanItemKind.PERSON;
  lines: ReadonlyArray<string>;
  scale: number;
  size: number;
  width: number;
};

type PlacedTile = { middle: number; tile: FamilyTile };

export type TileSizes = { nameSize: (id: string) => number; scale: number };

export type TiledBlock = { key: string; tiles: ReadonlyArray<PlacedTile>; width: number };
