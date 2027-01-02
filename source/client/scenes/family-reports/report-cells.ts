import type { TextPlace, TextStyle } from '#source/client/scenes/book/book-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { greatest } from '#source/domain/extremes';

export function scaledStyle(style: TextStyle, scale: number): TextStyle {
  return { ...style, lineHeight: style.lineHeight * scale, size: style.size * scale };
}

export function writeCells(writer: BookWriter, cells: ReadonlyArray<ReportCell>): void {
  const columns = cells.map(({ blocks, place }) => ({
    lines: blocks.flatMap(({ style, text }): ReadonlyArray<StyledLine> =>
      writer.wrapped(text, style, place.width).map((line) => ({ line, style })),
    ),
    place,
  }));
  const height = greatest(columns.map(({ lines }) => heightOf(lines)));
  writer.room(height);
  const { top } = writer;
  for (const { lines, place } of columns) {
    let y = top;
    for (const { line, style } of lines) {
      writer.line(line, y + style.size, style, place);
      y += style.lineHeight;
    }
  }
  writer.skip(height);
}

function heightOf(lines: ReadonlyArray<StyledLine>): number {
  let height = 0;
  for (const { style } of lines) {
    height += style.lineHeight;
  }
  return height;
}

type ReportBlock = { style: TextStyle; text: string };

export type ReportCell = { blocks: ReadonlyArray<ReportBlock>; place: TextPlace };

type StyledLine = { line: string; style: TextStyle };
