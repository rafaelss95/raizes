import type { WrittenLetter } from '#source/client/scenes/print-tree/letter-outlines';

export enum PrintModel {
  CANOPY = 'canopy',
  FAMILY = 'family',
  RINGS = 'rings',
}

export enum PaperSize {
  A1 = 'a1',
  A2 = 'a2',
  A3 = 'a3',
}

export const singleSheet: SheetGrid = { across: 1, down: 1 };

export type GenerationLimit = { known: number; shown: number };

export type PaperSheets = ReadonlyMap<PaperSize, PrintSheet>;

export type PrintPaper = { paperWidth: number; title: string };

export type PrintPlace = { scale: number; x: number; y: number };

export type PrintShape = ShapeLook & ShapePath;

export type PrintSheet = PrintSize & SheetDrawing;

export type PrintSize = { grid: SheetGrid; height: number; smallestText: number; width: number };

export type ShapeLook = {
  dash?: readonly [number, number];
  fill?: string;
  opacity?: number;
  stroke?: string;
  width?: number;
};

type ShapePath = { letters?: ReadonlyArray<WrittenLetter>; path?: string; place?: PrintPlace };

type SheetDrawing = {
  background: string;
  limit: GenerationLimit | null;
  personCount: number;
  shapes: ReadonlyArray<PrintShape>;
};

export type SheetGrid = { across: number; down: number };
