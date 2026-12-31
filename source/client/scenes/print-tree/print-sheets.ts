import type { PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { canopySheet } from '#source/client/scenes/print-tree/canopy-sheet';
import { familySheet } from '#source/client/scenes/print-tree/family-sheet';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { ringSheet } from '#source/client/scenes/print-tree/ring-sheet';

export function printSheet(model: PrintModel, rootId: string): PrintSheet {
  switch (model) {
    case PrintModel.CANOPY:
      return canopySheet(rootId);
    case PrintModel.FAMILY:
      return familySheet(rootId);
    case PrintModel.RINGS:
      return ringSheet(rootId);
  }
}
