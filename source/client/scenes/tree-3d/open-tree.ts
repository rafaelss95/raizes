import type { Badge } from '#source/client/scenes/tree-3d/badges';
import type { Camera, Size } from '#source/client/scenes/tree-3d/camera';
import type { TreeGraphics } from '#source/client/scenes/tree-3d/graphics';
import type { PersonSpot } from '#source/client/scenes/tree-3d/tree-names';
import type { Tree3D, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { isHidden } from '#source/client/context-menu/hidden';
import { elementOf } from '#source/client/page/dom';
import { openingCamera } from '#source/client/scenes/tree-3d/camera';

let openedTree: OpenTree | null = null;

export function currentTree(): OpenTree | null {
  return openedTree;
}

export function forgetTree(): void {
  openedTree = null;
}

export function isTreeShown(): boolean {
  return !isHidden(treeViewer());
}

export function rememberTree({ graphics, rootId, tree }: NewTree): OpenTree {
  const now = performance.now();
  openedTree = {
    badges: new Map(),
    camera: openingCamera,
    chosen: null,
    clock: 0,
    flight: null,
    graphics,
    growth: 0,
    hiddenIds: new Set(),
    lastFrameAt: now,
    lastMovedAt: now,
    nameVisibility: new Map(),
    request: 0,
    rootId,
    sharpness: 2,
    slowFrameCount: 0,
    spinSpeed: 0,
    spots: [],
    tree,
  };
  return openedTree;
}

export function treeScreen(): Size {
  const { clientHeight, clientWidth } = treeViewer();
  return { height: clientHeight, width: clientWidth };
}

export function treeViewer(): HTMLElement {
  return elementOf('tree-3d', HTMLElement);
}

type Flight = { duration: number; elapsed: number; from: Camera; to: Camera };

type NewTree = { graphics: TreeGraphics; rootId: string; tree: Tree3D };

export type OpenTree = {
  badges: Map<string, Badge>;
  camera: Camera;
  chosen: TreePerson | null;
  clock: number;
  flight: Flight | null;
  graphics: TreeGraphics;
  growth: number;
  hiddenIds: ReadonlySet<string>;
  lastFrameAt: number;
  lastMovedAt: number;
  nameVisibility: Map<string, number>;
  request: number;
  rootId: string;
  sharpness: number;
  slowFrameCount: number;
  spinSpeed: number;
  spots: ReadonlyArray<PersonSpot>;
  tree: Tree3D;
};
