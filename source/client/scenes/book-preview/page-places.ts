import type { Area } from '#source/client/scenes/book-film/sheets';
import { textScale } from '#source/client/page/text-scale';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { pageSize } from '#source/client/scenes/book/book-types';

const gaps = { group: 14, page: 4, row: 7 };
const LABEL_HEIGHT_IN_PIXELS = 34;
const LARGEST_SCALE = 0.8;
const margin = { height: 16, width: 20 };
const PILE_IN_PIXELS = 10;
const SEARCH_STEPS = 14;
export const tilePage = {
  height: (bookPage.width * pageSize.height) / pageSize.width,
  width: bookPage.width,
};

export function pagePlaces(groups: ReadonlyArray<PageGroup>, area: Area): DeskPlaces {
  const { rows, scale } = largestLayout(groups, area);
  const pageHeight = (tilePage.height + PILE_IN_PIXELS) * scale;
  const rowHeight = pageHeight + labelHeight() + gaps.row;
  const top = area.y + (area.height - rows.length * rowHeight + gaps.row) / 2;
  const places = rows.flatMap((row, rowIndex) => {
    const y = top + rowIndex * rowHeight;
    let left = area.x + (area.width - rowWidth(row, scale)) / 2;
    return row.map((group) => {
      const width = pagesWidth(group, scale);
      const x = left + (groupWidth(group, scale) - width) / 2;
      const step = tilePage.width * scale + gaps.page;
      left += groupWidth(group, scale) + gaps.group;
      return {
        label: { width, x: x + width / 2, y: y + pageHeight },
        pages: Array.from({ length: group.count }, (_page, index) => ({
          scale,
          x: x + index * step,
          y,
        })),
      };
    });
  });
  return { labels: places.map(({ label }) => label), pages: places.flatMap(({ pages }) => pages) };
}

function groupWidth(group: PageGroup, scale: number): number {
  return Math.max(group.labelWidth, pagesWidth(group, scale));
}

function labelHeight(): number {
  return LABEL_HEIGHT_IN_PIXELS * textScale();
}

function largestLayout(groups: ReadonlyArray<PageGroup>, area: Area): DeskLayout {
  let best: DeskLayout = { rows: [groups], scale: 0 };
  for (const rows of rowChoices(groups)) {
    const scale = scaleOf(rows, area);
    best = scale > best.scale ? { rows, scale } : best;
  }
  return best;
}

function pagesWidth({ count }: PageGroup, scale: number): number {
  return count * tilePage.width * scale + (count - 1) * gaps.page + PILE_IN_PIXELS * scale;
}

function rowChoices(groups: ReadonlyArray<PageGroup>): ReadonlyArray<DeskRows> {
  return groups.flatMap((_group, index) => {
    const row = groups.slice(0, index + 1);
    const rest = groups.slice(index + 1);
    return rest.length === 0 ? [[row]] : rowChoices(rest).map((rows) => [[row], rows].flat());
  });
}

function rowWidth(row: ReadonlyArray<PageGroup>, scale: number): number {
  let width = -gaps.group;
  for (const group of row) {
    width += gaps.group + groupWidth(group, scale);
  }
  return width;
}

function scaleOf(rows: DeskRows, area: Area): number {
  const labels = rows.length * (labelHeight() + gaps.row) - gaps.row;
  const down = (area.height - margin.height - labels) / rows.length;
  const width = area.width - margin.width;
  let fitting = 0;
  let largest = Math.min(LARGEST_SCALE, down / (tilePage.height + PILE_IN_PIXELS));
  for (let step = 0; step < SEARCH_STEPS && largest > fitting; step += 1) {
    const scale = step === 0 ? largest : (fitting + largest) / 2;
    if (rows.every((row) => rowWidth(row, scale) <= width)) {
      fitting = scale;
    } else {
      largest = scale;
    }
  }
  return fitting;
}

type DeskLayout = { rows: DeskRows; scale: number };

type DeskPlaces = { labels: ReadonlyArray<LabelPlace>; pages: ReadonlyArray<PagePlace> };

type DeskRows = ReadonlyArray<ReadonlyArray<PageGroup>>;

export type LabelPlace = { width: number; x: number; y: number };

export type PageGroup = { count: number; labelWidth: number };

export type PagePlace = { scale: number; turn?: number; x: number; y: number };
