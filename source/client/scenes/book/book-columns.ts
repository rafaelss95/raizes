import type { BookWriter } from '#source/client/scenes/book/book-writer';
import {
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { greatest } from '#source/domain/extremes';

const columns = { gap: 20, inner: 6, longestEnd: 0.45 };
const COLUMN_WIDTH_IN_POINTS = (CONTENT_WIDTH_IN_POINTS - columns.gap) / 2;
const LONGEST_END_IN_POINTS = COLUMN_WIDTH_IN_POINTS * columns.longestEnd;

export function writeColumns(writer: BookWriter, entries: ReadonlyArray<ColumnEntry>): void {
  const style = { ...textStyles.body, lineHeight: 15, size: 10 };
  const endStyle = { ...textStyles.label, size: 8.5 };
  for (let index = 0; index < entries.length; index += 2) {
    const pair = entries.slice(index, index + 2).map(({ end, id, name }) => {
      const endWidth = Math.min(writer.widthOf(end, endStyle), LONGEST_END_IN_POINTS);
      const nameWidth = COLUMN_WIDTH_IN_POINTS - endWidth - columns.inner;
      return {
        endLines: writer.wrapped(end, endStyle, LONGEST_END_IN_POINTS),
        id,
        lines: writer.wrapped(name, style, nameWidth),
      };
    });
    const lineCount = greatest(
      pair.flatMap(({ endLines, lines }) => [endLines.length, lines.length]),
    );
    writer.room(lineCount * style.lineHeight);
    for (const [column, { endLines, id, lines }] of pair.entries()) {
      const place = {
        width: COLUMN_WIDTH_IN_POINTS,
        x: pageSize.side + column * (COLUMN_WIDTH_IN_POINTS + columns.gap),
      };
      for (const [lineIndex, line] of lines.entries()) {
        writer.line(line, writer.top + style.size + lineIndex * style.lineHeight, style, place);
      }
      const endPlace = { ...place, align: TextAlign.END };
      for (const [lineIndex, line] of endLines.entries()) {
        const y = writer.top + style.size + lineIndex * style.lineHeight;
        writer.line(line, y, endStyle, endPlace);
      }
      writer.mention(id);
    }
    writer.skip(lineCount * style.lineHeight);
  }
}

type ColumnEntry = { end: string; id: string; name: string };
