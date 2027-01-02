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

test('stores a transparency only for the shape that has one', async () => {
  const bytes = await printedSheet(sampleSheet, { paperWidth: 420, title: 'Sample tree' });
  const file = await PDFDocument.load(bytes);
  const states = file.getPage(0).node.normalizedEntries().ExtGState;
  expect(states.keys()).toHaveLength(1);
});
