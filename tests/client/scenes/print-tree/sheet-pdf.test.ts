import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from 'vitest';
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
