import { expect, test } from 'vitest';
import { textStyles } from '#source/client/scenes/book/book-types';
import { createdWriter } from '#source/client/scenes/book/book-writer';

const PARAGRAPH = [
  'Abel Lago, filho de Bruno e de Celia, casou na Vila em abril de 1880.',
  'AVA, To. Ver: "ficha 12"; a água do poço não faltava.',
].join(' ');
const styles = Object.entries(textStyles).map(([name, style]) => ({ name, style }));
const widths = [150, 197, 240, 331];

test.each(styles)('fills each line of "$name" before it starts another', async ({ style }) => {
  const writer = await createdWriter();
  for (const width of widths) {
    const lines = writer.wrapped(PARAGRAPH, style, width);
    expect(lines.join(' ')).toBe(PARAGRAPH);
    const nextWords = [lines.slice(1).map((line) => line.split(' ', 1)), PARAGRAPH].flat(2);
    for (const [index, line] of lines.entries()) {
      expect(writer.widthOf(line, style)).toBeLessThanOrEqual(width);
      expect(writer.widthOf(`${line} ${nextWords[index]}`, style)).toBeGreaterThan(width);
    }
  }
});

test('keeps a line that is exactly as wide as the page', async () => {
  const writer = await createdWriter();
  for (const { style } of styles) {
    const width = writer.widthOf(PARAGRAPH, style);
    expect(writer.wrapped(PARAGRAPH, style, width)).toStrictEqual([PARAGRAPH]);
  }
});
