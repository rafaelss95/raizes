import { expect, test } from 'vitest';
import {
  isLegible,
  paperCentimeters,
  paperWidth,
  shouldShowFamily,
  suggestedPaper,
} from '#source/client/scenes/print-tree/print-paper';
import { PaperSize, PrintModel } from '#source/client/scenes/print-tree/print-types';
import { sampleSheet } from '#tests/client/scenes/fakes/sample-sheet';

const tallSheet = { ...sampleSheet, height: 594, width: 420 };

test('turns the paper as the drawing', () => {
  expect(paperWidth(sampleSheet, PaperSize.A2)).toBe(594);
  expect(paperWidth(tallSheet, PaperSize.A2)).toBe(420);
  expect(paperCentimeters(sampleSheet, PaperSize.A1)).toStrictEqual({ across: 84, down: 59 });
  expect(paperCentimeters(tallSheet, PaperSize.A3)).toStrictEqual({ across: 30, down: 42 });
});

test('knows when the letters are too small for the paper', () => {
  expect(isLegible(sampleSheet, PaperSize.A2)).toBe(true);
  expect(isLegible({ ...sampleSheet, smallestText: 3 }, PaperSize.A3)).toBe(false);
});

test('suggests a paper and the model with enough people', () => {
  expect(suggestedPaper(PrintModel.CANOPY)).toBe(PaperSize.A2);
  expect(suggestedPaper(PrintModel.FAMILY)).toBe(PaperSize.A1);
  expect(shouldShowFamily(sampleSheet)).toBe(true);
  expect(shouldShowFamily({ ...sampleSheet, personCount: 3 })).toBe(false);
});
