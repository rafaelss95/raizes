import type {
  PaperSheets,
  PrintSheet,
  PrintSize,
} from '#source/client/scenes/print-tree/print-types';
import { PaperSize, PrintModel } from '#source/client/scenes/print-tree/print-types';

const FEWEST_IN_CANOPY = 3;
const LEGIBLE_MILLIMETERS = 2.3;
const MILLIMETERS_PER_CENTIMETER = 10;
export const CUT_MILLIMETERS = 3;
export const printModels = [PrintModel.CANOPY, PrintModel.RINGS, PrintModel.FAMILY] as const;
export const printPapers = [PaperSize.A3, PaperSize.A2, PaperSize.A1] as const;
const closeViews = {
  [PrintModel.CANOPY]: { across: 0.5, down: 0.7 },
  [PrintModel.FAMILY]: { across: 0.5, down: 0.55 },
  [PrintModel.RINGS]: { across: 0.5, down: 0.37 },
} satisfies Record<PrintModel, PaperShare>;
const papers = {
  [PaperSize.A1]: { long: 841, short: 594 },
  [PaperSize.A2]: { long: 594, short: 420 },
  [PaperSize.A3]: { long: 420, short: 297 },
} satisfies Record<PaperSize, PaperSides>;
const suggestedPapers = {
  [PrintModel.CANOPY]: PaperSize.A2,
  [PrintModel.FAMILY]: PaperSize.A1,
  [PrintModel.RINGS]: PaperSize.A1,
} satisfies Record<PrintModel, PaperSize>;

export function closeView(model: PrintModel): PaperShare {
  return closeViews[model];
}

export function hasRoomInLargerPaper(
  sheets: PaperSheets | undefined,
  { limit }: PrintSheet,
): boolean {
  const largest = sheets?.get(PaperSize.A1)?.limit;
  return limit != null && (largest?.shown ?? limit.known) > limit.shown;
}

export function isLegible(sheet: PrintSize, paper: PaperSize): boolean {
  return (
    (sheet.smallestText * paperWidth(sheet, paper)) / (sheet.width / sheet.grid.across) >=
    LEGIBLE_MILLIMETERS
  );
}

export function isWide({ grid, height, width }: PrintSize): boolean {
  return width / grid.across > height / grid.down;
}

export function paperCentimeters(sheet: PrintSheet, paper: PaperSize): PaperCentimeters {
  const { long, short } = papers[paper];
  const [across, down] = isWide(sheet) ? [long, short] : [short, long];
  return {
    across: Math.round(across / MILLIMETERS_PER_CENTIMETER),
    down: Math.round(down / MILLIMETERS_PER_CENTIMETER),
  };
}

export function paperWidth(sheet: PrintSize, paper: PaperSize): number {
  const { long, short } = papers[paper];
  return isWide(sheet) ? long : short;
}

export function sheetCount({ grid }: PrintSheet): number {
  return grid.across * grid.down;
}

export function shouldShowFamily(canopy: PrintSheet): boolean {
  return canopy.personCount < FEWEST_IN_CANOPY;
}

export function suggestedPaper(model: PrintModel): PaperSize {
  return suggestedPapers[model];
}

export type PaperCentimeters = { across: number; down: number };

type PaperShare = { across: number; down: number };

type PaperSides = { long: number; short: number };
