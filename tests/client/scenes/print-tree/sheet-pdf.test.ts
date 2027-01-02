import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from 'vitest';
import { LetterStyle, straightText } from '#source/client/scenes/print-tree/letter-outlines';
import { printedSheet } from '#source/client/scenes/print-tree/sheet-pdf';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const POINTS_PER_MILLIMETER = 72 / 25.4;

test('writes one page with the paper and what is cut off', async () => {
  const bytes = await printedSheet(sampleSheet, { paperWidth: 420, title: 'Sample tree' });
  const file = await PDFDocument.load(bytes);
  const [page] = file.getPages();
  expect(file.getPageCount()).toBe(1);
  expect(file.getTitle()).toBe('Sample tree');
  expect(page?.getTrimBox().width).toBeCloseTo(420 * POINTS_PER_MILLIMETER);
  expect(page?.getTrimBox().height).toBeCloseTo(210 * POINTS_PER_MILLIMETER);
  expect(page?.getWidth()).toBeCloseTo(426 * POINTS_PER_MILLIMETER);
});

test('writes one page for each sheet and the drawing only once', async () => {
  const paper = { paperWidth: 420, title: 'Sample tree' };
  const grid = { across: 2, down: 3 };
  const size = { height: sampleSheet.height * 3, width: sampleSheet.width * 2 };
  const single = await printedSheet(sampleSheet, paper);
  const bytes = await printedSheet({ ...sampleSheet, ...size, grid }, paper);
  const file = await PDFDocument.load(bytes);
  const widths = file.getPages().map((page) => Math.round(page.getTrimBox().width));
  expect(widths).toStrictEqual(
    Array.from({ length: 6 }, () => Math.round(420 * POINTS_PER_MILLIMETER)),
  );
  expect(bytes.length).toBeLessThan(single.length * 3);
});

test('stores a transparency only for the shape that has one', async () => {
  const bytes = await printedSheet(sampleSheet, { paperWidth: 420, title: 'Sample tree' });
  const file = await PDFDocument.load(bytes);
  const entries = file.context.enumerateIndirectObjects().map(([, entry]) => String(entry));
  const transparencies = entries.join('\n').match(/\/GS-/gu);
  expect(transparencies).toHaveLength(1);
});

test('stores the outline of each letter once', async () => {
  const letters = straightText('ana anna', { size: 8, style: LetterStyle.REGULAR, x: 20, y: 20 });
  const shapes = [
    { fill: '#102030', letters },
    { fill: '#405060', letters },
    { fill: '#405060', letters, opacity: 0.5 },
  ];
  const paper = { paperWidth: 420, title: 'Sample tree' };
  const file = await PDFDocument.load(await printedSheet({ ...sampleSheet, shapes }, paper));
  const entries = file.context.enumerateIndirectObjects().map(([, entry]) => String(entry));
  expect(entries.filter((entry) => entry.includes('/Matrix [ 0.001 '))).toHaveLength(
    new Set(['a', 'n']).size,
  );
});
