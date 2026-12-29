import type { BookWriter } from '#source/client/scenes/book/book-writer';
import {
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';

const columns = { gap: 20 };
const COLUMN_WIDTH_IN_POINTS = (CONTENT_WIDTH_IN_POINTS - columns.gap) / 2;

export function writeColumns(writer: BookWriter, entries: ReadonlyArray<ColumnEntry>): void {
  const style = { ...textStyles.body, lineHeight: 15, size: 10 };
  const endStyle = { ...textStyles.label, size: 8.5 };
  for (let index = 0; index < entries.length; index += 2) {
    const pair = entries
      .slice(index, index + 2)
      .map(({ end, id, name }) => ({
        end,
        id,
        lines: writer.wrapped(
          name,
          style,
          COLUMN_WIDTH_IN_POINTS - writer.widthOf(end, endStyle) - 6,
        ),
      }));
    const lineCount = Math.max(...pair.map(({ lines }) => lines.length));
    writer.room(lineCount * style.lineHeight);
    for (const [column, { end, id, lines }] of pair.entries()) {
      const place = {
        width: COLUMN_WIDTH_IN_POINTS,
        x: pageSize.side + column * (COLUMN_WIDTH_IN_POINTS + columns.gap),
      };
      for (const [lineIndex, line] of lines.entries()) {
        writer.line(line, writer.top + style.size + lineIndex * style.lineHeight, style, place);
      }
      writer.line(end, writer.top + style.size, endStyle, { ...place, align: TextAlign.END });
      writer.mention(id);
    }
    writer.skip(lineCount * style.lineHeight);
  }
}

type ColumnEntry = { end: string; id: string; name: string };
