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

export type PrintPaper = { paperWidth: number; title: string };

export type PrintPlace = { scale: number; x: number; y: number };

export type PrintShape = ShapeLook & ShapePath;

export type PrintSheet = {
  background: string;
  grid: SheetGrid;
  height: number;
  personCount: number;
  shapes: ReadonlyArray<PrintShape>;
  smallestText: number;
  width: number;
};

export type ShapeLook = {
  dash?: readonly [number, number];
  fill?: string;
  opacity?: number;
  stroke?: string;
  width?: number;
};

type ShapePath = { letters?: ReadonlyArray<WrittenLetter>; path?: string; place?: PrintPlace };

export type SheetGrid = { across: number; down: number };
