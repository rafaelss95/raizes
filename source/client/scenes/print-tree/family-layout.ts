import type { FamilyLink, MeasuredRow } from '#source/client/scenes/print-tree/family-links';
import type { FamilyPaper } from '#source/client/scenes/print-tree/family-paper';
import type { PlanRow } from '#source/client/scenes/print-tree/family-plan';
import type { FamilyChannel, FamilyRoutes } from '#source/client/scenes/print-tree/family-routes';
import type { TiledBlock, TileSizes } from '#source/client/scenes/print-tree/family-tiles';
import type { SpacedItem, SpacedRow, Spring } from '#source/client/scenes/print-tree/row-spacing';
import { family } from '#source/client/family/family-store';
import { ancestorDepths } from '#source/client/family/relatives';
import { familyLinks } from '#source/client/scenes/print-tree/family-links';
import { familyGrids, familyPaper } from '#source/client/scenes/print-tree/family-paper';
import { familyPlan } from '#source/client/scenes/print-tree/family-plan';
import { channelsOf, routesOf } from '#source/client/scenes/print-tree/family-routes';
import { tiledBlock, tileHeight } from '#source/client/scenes/print-tree/family-tiles';
import { spacedRows, stackedLength } from '#source/client/scenes/print-tree/row-spacing';
import { greatest, least } from '#source/domain/extremes';

const BLOCK_SPACE_IN_MILLIMETERS = 10;
const DRAFT_ROUNDS = 60;
const FIT_TOLERANCE = 0.01;
const FIRST_ROW_SPACE_IN_MILLIMETERS = 13;
const LAST_ROW_SPACE_IN_MILLIMETERS = 24;
const SCALE_STEP = 0.96;
const SMALLEST_SCALE = 0.58;
const SPACE_ABOVE_ROWS_IN_MILLIMETERS = 24;
const TALLEST_ROW_IN_MILLIMETERS = 56;
const nameSizes = { ancestor: [6.2, 6.2, 5.6], other: 4.9, root: 8.2 };
export const laneSpace = { above: 3, below: 5.6, between: 2.1, shortest: 5 };

export function familyLayout(rootId: string, isShown: (id: string) => boolean): FamilyLayout {
  const { startPersonId } = family();
  const planRows = familyPlan(startPersonId, isShown).toReversed();
  const line = ancestorDepths(startPersonId);
  const nameSize = (id: string): number =>
    id === rootId
      ? nameSizes.root
      : (nameSizes.ancestor[line.get(id) ?? Infinity] ?? nameSizes.other);
  const widest = greatest(
    measuredRows(planRows, { nameSize, scale: 1 }).map((row) => rowWidth(blockItems(row, 1))),
  );
  const shortDowns = new Set<number>();
  for (const grid of familyGrids) {
    if (shortDowns.has(grid.down)) {
      continue;
    }
    const paper = familyPaper(grid);
    let scale = Math.min(1, (paper.right - paper.left) / widest);
    while (scale >= SMALLEST_SCALE) {
      const rows = measuredRows(planRows, { nameSize, scale });
      const { isShort, layout, share } = triedLayout(rows, { line, paper, scale });
      if (layout != null) {
        return layout;
      }
      if (isShort && scale * share < SMALLEST_SCALE) {
        shortDowns.add(grid.down);
        break;
      }
      scale = nextScale(scale, share);
    }
  }
  throw new RangeError('The family does not fit in the largest poster.');
}

function blockItems({ blocks }: MeasuredRow, scale: number): ReadonlyArray<SpacedItem> {
  return blocks.map(({ key, width }) => ({ gap: BLOCK_SPACE_IN_MILLIMETERS * scale, key, width }));
}

function evenlyTitledRows(rows: ReadonlyArray<MeasuredRow>, paper: FamilyPaper): number {
  const heights = rowHeights(
    rows.map(() => 0),
    roomIn(paper),
  );
  return titledRows(rows, topsOf(heights, paper.top + FIRST_ROW_SPACE_IN_MILLIMETERS), paper);
}

function laneHeight(laneCount: number, scale: number): number {
  const { above, below, between, shortest } = laneSpace;
  return above + Math.max(shortest, (laneCount - 1) * between * scale) + below;
}

function measuredRows(
  planRows: ReadonlyArray<PlanRow>,
  sizes: TileSizes,
): ReadonlyArray<MeasuredRow> {
  return planRows.map(({ blocks, level }) => {
    const tiled = blocks.map((block) => tiledBlock(block, sizes));
    const heights = tiled.flatMap(({ tiles }) => tiles.map(({ tile }) => tileHeight(tile)));
    return { blocks: tiled, bottom: greatest(heights), level };
  });
}

function nextScale(scale: number, share: number): number {
  const next = scale * Math.min(SCALE_STEP, share);
  const isLastTry = scale > SMALLEST_SCALE && scale * share >= SMALLEST_SCALE;
  return isLastTry ? Math.max(next, SMALLEST_SCALE) : next;
}

function roomIn({ height, top }: FamilyPaper): number {
  return height - top - LAST_ROW_SPACE_IN_MILLIMETERS;
}

function roomOfRows(
  rows: ReadonlyArray<MeasuredRow>,
  { laneCounts }: FamilyRoutes<FamilyLink>,
  { paper, scale }: LayoutSize,
): RowsRoom {
  const [oldest] = rows;
  const lanesAt = (level: number): number => laneHeight(laneCounts.get(level) ?? 0, scale);
  const needs = rows.map(({ bottom, level }) => bottom + lanesAt(level));
  const above = Math.max(0, lanesAt((oldest?.level ?? 0) + 1) - SPACE_ABOVE_ROWS_IN_MILLIMETERS);
  const room = roomIn(paper);
  return { above, heights: rowHeights(needs, room - above), share: room / (sumOf(needs) + above) };
}

function rowWidth(items: ReadonlyArray<SpacedItem>): number {
  return stackedLength(items) + ((items.at(0)?.width ?? 0) + (items.at(-1)?.width ?? 0)) / 2;
}

function rowHeights(needs: ReadonlyArray<number>, room: number): ReadonlyArray<number> {
  const even = Math.min(TALLEST_ROW_IN_MILLIMETERS, room / needs.length);
  if (needs.every((need) => need <= even)) {
    return needs.map(() => even);
  }
  const spare = (room - sumOf(needs)) / needs.length;
  return needs.map((need) => Math.max(need, Math.min(TALLEST_ROW_IN_MILLIMETERS, need + spare)));
}

function spacedBlocks(
  rows: ReadonlyArray<MeasuredRow>,
  { highs, links, size: { line, paper, scale } }: BlocksSpace,
): SpacedBlocks {
  const springs = links.map((link) => springOf(link, line));
  const windowAt = (index: number): RowWindow => ({ high: highs[index] ?? 0, low: paper.left });
  const drafts = rows.map((row, index) => spacedRow(blockItems(row, scale), windowAt(index)));
  const draftShare = widthShare(drafts);
  if (draftShare < 1) {
    return { middles: new Map(), share: draftShare };
  }
  const draftMiddles = spacedRows(drafts, springs, DRAFT_ROUNDS);
  const channels = channelsOf(links, draftMiddles);
  const spaced = rows.map((row, index) => {
    const places = channels.places.get(row.level) ?? [];
    return spacedRow(withChannels(blockItems(row, scale), places, draftMiddles), windowAt(index));
  });
  const share = widthShare(spaced);
  return {
    middles: share < 1 ? draftMiddles : spacedRows(spaced, [springs, channels.springs].flat()),
    share,
  };
}

function spacedRow(items: ReadonlyArray<SpacedItem>, { high, low }: RowWindow): SpacedRow {
  return {
    high: high - (items.at(-1)?.width ?? 0) / 2,
    items,
    low: low + (items.at(0)?.width ?? 0) / 2,
  };
}

function springOf(link: FamilyLink, line: ReadonlyMap<string, number>): Spring {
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

function sumOf(numbers: ReadonlyArray<number>): number {
  let total = 0;
  for (const number of numbers) {
    total += number;
  }
  return total;
}

function topsOf(heights: ReadonlyArray<number>, first: number): ReadonlyArray<number> {
  let top = first;
  return heights.map((height) => {
    const own = top;
    top += height;
    return own;
  });
}

function titledRows(
  rows: ReadonlyArray<MeasuredRow>,
  tops: ReadonlyArray<number>,
  paper: FamilyPaper,
): number {
  const ends = rows.map(({ bottom }, index) => (tops[index] ?? 0) + bottom);
  return ends.filter((end) => end < paper.titleBottom).length + 1;
}

function triedLayout(
  rows: ReadonlyArray<MeasuredRow>,
  size: LayoutSize,
  titledCount = evenlyTitledRows(rows, size.paper),
): LayoutTry {
  const { paper, scale } = size;
  const links = familyLinks(rows);
  const highs = rows.map((_row, index) => (index < titledCount ? paper.titleLeft : paper.right));
  const { middles, share } = spacedBlocks(rows, { highs, links, size });
  if (share < 1) {
    return { isShort: false, layout: null, share };
  }
  const routes = routesOf(links, middles);
  const { above, heights, share: heightShare } = roomOfRows(rows, routes, size);
  if (heightShare < 1) {
    return { isShort: true, layout: null, share: heightShare };
  }
  const tops = topsOf(heights, paper.top + FIRST_ROW_SPACE_IN_MILLIMETERS + above);
  const nextCount = titledRows(rows, tops, paper);
  if (nextCount > titledCount) {
    return triedLayout(rows, size, nextCount);
  }
  const placed = rows.map(({ blocks, bottom, level }, index) => ({
    blocks: blocks.map((block) => ({ ...block, x: middles.get(block.key) ?? 0 })),
    bottom,
    height: heights[index] ?? 0,
    level,
    top: tops[index] ?? 0,
  }));
  return { isShort: false, layout: { links, paper, routes, rows: placed, scale }, share: 1 };
}

function widthShare(rows: ReadonlyArray<SpacedRow>): number {
  return least(
    rows.map(({ high, items, low }) => {
      const length = stackedLength(items);
      return length === 0 ? 1 : (high - low + FIT_TOLERANCE) / length;
    }),
  );
}

function withChannels(
  items: ReadonlyArray<SpacedItem>,
  channels: ReadonlyArray<FamilyChannel>,
  middles: ReadonlyMap<string, number>,
): ReadonlyArray<SpacedItem> {
  const blocks = items.map((item) => ({ item, middle: middles.get(item.key) ?? 0 }));
  const lines = channels.map(({ key, middle }) => ({ item: { gap: 0, key, width: 1.5 }, middle }));
  return [blocks, lines]
    .flat()
    .toSorted((one, other) => one.middle - other.middle)
    .map(({ item }) => item);
}

type BlockPlace = { x: number };

type BlocksSpace = {
  highs: ReadonlyArray<number>;
  links: ReadonlyArray<FamilyLink>;
  size: LayoutSize;
};

export type FamilyLayout = {
  links: ReadonlyArray<FamilyLink>;
  paper: FamilyPaper;
  routes: FamilyRoutes<FamilyLink>;
  rows: ReadonlyArray<FamilyRow>;
  scale: number;
};

export type FamilyRow = {
  blocks: ReadonlyArray<PlacedBlock>;
  bottom: number;
  height: number;
  level: number;
  top: number;
};

type LayoutSize = { line: ReadonlyMap<string, number>; paper: FamilyPaper; scale: number };

type LayoutTry = { isShort: boolean; layout: FamilyLayout | null; share: number };

type PlacedBlock = BlockPlace & TiledBlock;

type RowWindow = { high: number; low: number };

type RowsRoom = { above: number; heights: ReadonlyArray<number>; share: number };

type SpacedBlocks = { middles: ReadonlyMap<string, number>; share: number };
