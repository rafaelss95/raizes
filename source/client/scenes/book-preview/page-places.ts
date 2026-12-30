import type { Area } from '#source/client/scenes/book-film/sheets';
import { bookPage } from '#source/client/scenes/book-film/book-volume';

const PAGE_GAP_IN_PIXELS = 11;
const LARGEST_SCALE = 0.8;
const LABEL_HEIGHT_IN_PIXELS = 19;
const pile = { height: 8, width: 14 };
const margin = { height: 18, width: 28 };

export function pagePlaces(count: number, area: Area): ReadonlyArray<PagePlace> {
  const { columnCount, rowCount, scale } = largestGrid(count, area);
  const height = (bookPage.height + pile.height) * scale + LABEL_HEIGHT_IN_PIXELS;
  const width = (bookPage.width + pile.width) * scale;
  const top = area.y + (area.height - rowCount * height) / 2;
  return Array.from({ length: count }, (_item, index) => {
    const row = Math.floor(index / columnCount);
    const inRow = Math.min(columnCount, count - row * columnCount);
    const rowWidth = inRow * width + (inRow - 1) * PAGE_GAP_IN_PIXELS;
    const left = area.x + (area.width - rowWidth + pile.width * scale) / 2;
    const column = index % columnCount;
    return { scale, x: left + column * (width + PAGE_GAP_IN_PIXELS), y: top + row * height };
  });
}

export function pagesHeight(scale: number): number {
  return (bookPage.height + pile.height) * scale;
}

function gridOf(count: number, columnCount: number, area: Area): PageGrid {
  const rowCount = Math.ceil(count / columnCount);
  const width = area.width - margin.width - (columnCount - 1) * PAGE_GAP_IN_PIXELS;
  const height = area.height - margin.height - rowCount * LABEL_HEIGHT_IN_PIXELS;
  const scale = Math.min(
    LARGEST_SCALE,
    width / (columnCount * (bookPage.width + pile.width)),
    height / (rowCount * (bookPage.height + pile.height)),
  );
  return { columnCount, rowCount, scale: Math.max(0, scale) };
}

function largestGrid(count: number, area: Area): PageGrid {
  let best = gridOf(count, 1, area);
  for (let columnCount = 2; columnCount <= count; columnCount += 1) {
    const grid = gridOf(count, columnCount, area);
    best = grid.scale > best.scale ? grid : best;
  }
  return best;
}

type PageGrid = { columnCount: number; rowCount: number; scale: number };

export type PagePlace = { scale: number; turn?: number; x: number; y: number };
