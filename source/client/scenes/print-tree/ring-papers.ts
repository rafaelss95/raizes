import type {
  PaperSheets,
  PaperSize,
  PrintSheet,
} from '#source/client/scenes/print-tree/print-types';
import { ancestorDepths } from '#source/client/family/relatives';
import { isLegible, printPapers } from '#source/client/scenes/print-tree/print-paper';
import { singleSheet } from '#source/client/scenes/print-tree/print-types';
import { smallestName } from '#source/client/scenes/print-tree/ring-plates';
import { ringPaper, ringSheet } from '#source/client/scenes/print-tree/ring-sheet';
import { greatest } from '#source/domain/extremes';

const FEWEST_GENERATIONS = 4;

export function ringSheets(rootId: string): PaperSheets {
  const known = greatest([...ancestorDepths(rootId).values()]);
  const sheets = new Map<PaperSize, PrintSheet>();
  let shown = known;
  let sheet: PrintSheet | null = null;
  for (const size of printPapers.toReversed()) {
    const legible = legibleGenerations(rootId, shown, size);
    if (sheet == null || legible < shown) {
      sheet = ringSheet(rootId, { known, shown: legible });
      shown = legible;
    }
    sheets.set(size, sheet);
  }
  return sheets;
}

function legibleGenerations(rootId: string, most: number, size: PaperSize): number {
  for (let generationCount = most; generationCount > FEWEST_GENERATIONS; generationCount -= 1) {
    const smallestText = smallestName(rootId, generationCount);
    if (isLegible({ ...ringPaper, grid: singleSheet, smallestText }, size)) {
      return generationCount;
    }
  }
  return Math.min(most, FEWEST_GENERATIONS);
}
