import type { Curve, Vector } from '#source/client/scenes/tree-3d/vectors';

export enum TreeSide {
  FATHER = 'father',
  MOTHER = 'mother',
  ROOT = 'root',
}

export type Leaf = {
  color: readonly [number, number, number];
  flexibility: number;
  light: number;
  occlusion: number;
  phase: number;
  position: Vector;
  size: number;
  spin: Vector;
  time: number;
};

export type LeafCluster = { position: Vector; radius: number; side: TreeSide; time: number };

export type Limb = {
  curve: Curve;
  endRadius: number;
  endTime: number;
  isTrunk: boolean;
  side: TreeSide;
  startRadius: number;
  startTime: number;
};

export type Tree3D = {
  canopyRadius: number;
  canopyWidth: number;
  growthEnd: number;
  leaves: ReadonlyArray<Leaf>;
  limbs: ReadonlyArray<Limb>;
  people: ReadonlyArray<TreePerson>;
  topEdge: number;
};

export type TreePerson = {
  id: string;
  isSmaller: boolean;
  level: number;
  path: ReadonlyArray<Limb>;
  position: Vector;
  side: TreeSide;
  time: number;
};
