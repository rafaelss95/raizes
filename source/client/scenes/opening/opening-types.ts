import type { Point } from '#source/client/motion/curves';
import type { CanvasFrame } from '#source/client/scenes/camera/canvas-frame';
import type { SceneSide } from '#source/client/scenes/opening/night-colors';

export type LimbChild = { level: number; x: number; y: number };

export type NameNeighbor = { distance: number; nameWidth: number };

export type OpeningLeaf = {
  angle: number;
  color: string;
  moment: number;
  phase: number;
  size: number;
  x: number;
  y: number;
};

export type OpeningNode = {
  appearsAt: number;
  birthTime: number;
  child: LimbChild | null;
  endWidth: number;
  givenName: string;
  growthTime: number;
  id: string;
  initials: string;
  level: number;
  limbPoints: ReadonlyArray<Point>;
  neighbors: ReadonlyArray<NameNeighbor>;
  side: SceneSide;
  startWidth: number;
  x: number;
  y: number;
};

export type OpeningScene = {
  arrival: number;
  boxes: ReadonlyArray<SceneBox>;
  depth: number;
  descendantCount: number;
  id: string;
  leaves: ReadonlyArray<OpeningLeaf>;
  light: number;
  nodes: ReadonlyArray<OpeningNode>;
  packedLeaves: ReadonlyArray<OpeningLeaf>;
  pollenGrains: ReadonlyArray<Pollen>;
  rows: ReadonlyArray<ReadonlyArray<OpeningNode>>;
};

export type OpeningStage = {
  canvas: HTMLCanvasElement;
  footer: number;
  height: number;
  scale: number;
  top: number;
  width: number;
};

export type OpeningView = { placed: (point: Point) => Point; zoom: number };

export type Painting = { frame: CanvasFrame; scene: OpeningScene; time: number; view: OpeningView };

export type Pollen = { phase: number; size: number; speed: number; x: number; y: number };

export type SceneBox = { bottom: number; left: number; right: number; top: number };

export type StageSpace = { footer: number; height: number; top: number; width: number };
