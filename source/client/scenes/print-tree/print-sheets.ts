import type { PaperSheets, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { canopySheet } from '#source/client/scenes/print-tree/canopy-sheet';
import { familySheet } from '#source/client/scenes/print-tree/family-sheet';
import { printPapers } from '#source/client/scenes/print-tree/print-paper';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { ringSheets } from '#source/client/scenes/print-tree/ring-papers';

export function printSheets(model: PrintModel, rootId: string): PaperSheets {
  switch (model) {
    case PrintModel.CANOPY:
      return inEveryPaper(canopySheet(rootId));
    case PrintModel.FAMILY:
      return inEveryPaper(familySheet(rootId));
    case PrintModel.RINGS:
      return ringSheets(rootId);
  }
}

function inEveryPaper(sheet: PrintSheet): PaperSheets {
  return new Map(printPapers.map((paper) => [paper, sheet]));
}
