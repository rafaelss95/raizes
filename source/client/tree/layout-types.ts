export enum LayoutMode {
  CANOPY = 'canopy',
  FAN = 'fan',
  READING = 'reading',
}

export type Layout = {
  edges: ReadonlyArray<LayoutEdge>;
  mode: LayoutMode;
  personIds: ReadonlyArray<string>;
  positions: ReadonlyMap<string, LayoutPosition>;
  worldHeight: number;
  worldWidth: number;
};

export type LayoutEdge = { child: string; isCollateral: boolean; parent: string };

export type LayoutPosition = { x: number; y: number };
