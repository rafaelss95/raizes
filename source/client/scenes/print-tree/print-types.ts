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

export type PrintPaper = { paperWidth: number; title: string };

export type PrintPlace = { scale: number; x: number; y: number };

export type PrintShape = {
  dash?: readonly [number, number];
  fill?: string;
  opacity?: number;
  path: string;
  place?: PrintPlace;
  stroke?: string;
  width?: number;
};

export type PrintSheet = {
  background: string;
  height: number;
  personCount: number;
  shapes: ReadonlyArray<PrintShape>;
  smallestText: number;
  width: number;
};
