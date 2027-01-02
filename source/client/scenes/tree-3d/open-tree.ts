import type { Badge } from '#source/client/scenes/tree-3d/badges';
import type { Camera, Size } from '#source/client/scenes/tree-3d/camera';
import type { PersonSpot } from '#source/client/scenes/tree-3d/tree-names';
import type { TreeParts } from '#source/client/scenes/tree-3d/tree-parts';
import type { Tree3D, TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { Store } from '#source/client/app/store';
import { isHidden } from '#source/client/context-menu/hidden';
import { elementOf } from '#source/client/page/dom';
import { openingCamera } from '#source/client/scenes/tree-3d/camera';

const startLook: TreeLook = { captionId: null, isDaytime: false, isHintShown: false };
const names: NamesPlace = { canvas: null };
export const openedTree = new Store<OpenTree | null>(null);
export const treeLook = new Store<TreeLook>(startLook);

export function currentTree(): OpenTree | null {
  return openedTree.current();
}

export function changeLook(change: Partial<TreeLook>): void {
  treeLook.change({ ...treeLook.current(), ...change });
}

export function forgetTree(): void {
  openedTree.change(null);
}

export function keepNamesCanvas(canvas: HTMLCanvasElement): void {
  names.canvas = canvas;
}

export function namesCanvas(): HTMLCanvasElement | null {
  return names.canvas;
}

export function isTreeShown(): boolean {
  return !isHidden(treeViewer());
}

export function rememberSpots(spots: ReadonlyArray<PersonSpot>): void {
  Object.assign(openedTree.current() ?? {}, { spots });
}

export function rememberTree({ parts, rootId, tree }: NewTree): OpenTree {
  const now = performance.now();
  const opened: OpenTree = {
    badges: new Map(),
    camera: openingCamera,
    chosen: null,
    clock: 0,
    flight: null,
    growth: 0,
    hiddenIds: new Set(),
    key: `${rootId} ${String(now)}`,
    lastFrameAt: now,
    lastMovedAt: now,
    nameVisibility: new Map(),
    parts,
    redraw: null,
    rootId,
    sharpness: 2,
    slowFrameCount: 0,
    spinSpeed: 0,
    spots: [],
    tree,
  };
  openedTree.change(opened);
  return opened;
}

export function treeScreen(): Size {
  const { clientHeight, clientWidth } = treeViewer();
  return { height: clientHeight, width: clientWidth };
}

export function treeSharpness(): number {
  return Math.min(currentTree()?.sharpness ?? 1, devicePixelRatio);
}

export function treeViewer(): HTMLElement {
  return elementOf('tree-3d', HTMLElement);
}

type Flight = { duration: number; elapsed: number; from: Camera; to: Camera };

type NamesPlace = { canvas: HTMLCanvasElement | null };

type NewTree = { parts: TreeParts; rootId: string; tree: Tree3D };

export type OpenTree = {
  badges: Map<string, Badge>;
  camera: Camera;
  chosen: TreePerson | null;
  clock: number;
  flight: Flight | null;
  growth: number;
  hiddenIds: ReadonlySet<string>;
  key: string;
  lastFrameAt: number;
  lastMovedAt: number;
  nameVisibility: Map<string, number>;
  parts: TreeParts;
  redraw: (() => void) | null;
  rootId: string;
  sharpness: number;
  slowFrameCount: number;
  spinSpeed: number;
  spots: ReadonlyArray<PersonSpot>;
  tree: Tree3D;
};

type TreeLook = { captionId: string | null; isDaytime: boolean; isHintShown: boolean };
