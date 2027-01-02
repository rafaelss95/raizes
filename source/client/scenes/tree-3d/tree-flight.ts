import type { Camera } from '#source/client/scenes/tree-3d/camera';
import type { OpenTree } from '#source/client/scenes/tree-3d/open-tree';
import type { TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { updateAddress } from '#source/client/app/address';
import { viewState } from '#source/client/app/view-state';
import { clamp, smoothStep } from '#source/client/motion/easing';
import { isMotionReduced } from '#source/client/page/dom';
import { cameraBetween, nearestAngle, wholeView } from '#source/client/scenes/tree-3d/camera';
import { drawTree, paintTree } from '#source/client/scenes/tree-3d/draw-tree';
import {
  changeLook,
  currentTree,
  isTreeShown,
  treeLook,
  treeScreen,
} from '#source/client/scenes/tree-3d/open-tree';
import { added } from '#source/client/scenes/tree-3d/vectors';

const REST_IN_MILLISECONDS = 4500;

export function chooseInTree(id: string | null): void {
  const opened = currentTree();
  if (opened == null || !isTreeShown()) {
    return;
  }
  const chosen = opened.tree.people.find((person) => person.id === id) ?? null;
  if (id == null || chosen != null) {
    opened.chosen = chosen;
    showChosen(chosen?.id ?? null);
    flyToChosen(opened);
  }
}

export function flyTo(destination: Partial<Camera>, duration: number): void {
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const to = { ...opened.camera, ...destination };
  opened.spinSpeed = 0;
  if (isMotionReduced()) {
    opened.camera = to;
    drawTree();
    return;
  }
  opened.flight = { duration, elapsed: 0, from: opened.camera, to };
}

export function hideHint(): void {
  if (treeLook.current().isHintShown) {
    changeLook({ isHintShown: false });
  }
}

export function runTree(now: number): void {
  const opened = currentTree();
  if (opened == null || !isTreeShown() || isMotionReduced()) {
    return;
  }
  const elapsed = (now - opened.lastFrameAt) / 1000;
  const step = clamp(elapsed, 0, 0.05);
  opened.lastFrameAt = now;
  opened.clock += step;
  opened.growth += step;
  keepFluid(elapsed);
  moveCamera(now, step);
  paintTree(opened);
}

function cameraNear({ isSmaller, position }: TreePerson, { turn }: Camera): Camera {
  const { x, z } = position;
  return {
    distance: isSmaller ? 4 : 5,
    rise: 0.14,
    target: added(position, { x: 0, y: -0.12, z: 0 }),
    turn: Math.hypot(x, z) > 0.4 ? nearestAngle(turn, Math.atan2(x, z)) : turn,
  };
}

function flyToChosen({ camera, chosen, tree }: OpenTree): void {
  if (chosen == null) {
    flyTo(wholeView(tree, treeScreen()), 1.5);
  } else {
    flyTo(cameraNear(chosen, camera), 1.7);
  }
}

function keepFluid(elapsed: number): void {
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const isSlow = elapsed > 0.03 && elapsed < 0.4;
  opened.slowFrameCount = Math.max(0, opened.slowFrameCount + (isSlow ? 1 : -1));
  if (opened.slowFrameCount > 14 && opened.sharpness > 1) {
    opened.sharpness = Math.max(1, opened.sharpness - 0.25);
    opened.slowFrameCount = 0;
  }
}

function moveCamera(now: number, step: number): void {
  const opened = currentTree();
  if (opened == null) {
    return;
  }
  const { camera, chosen, flight, lastMovedAt } = opened;
  if (flight == null) {
    const rest = clamp((now - lastMovedAt - REST_IN_MILLISECONDS) / 1500);
    opened.spinSpeed *= Math.exp(-step * 2.6);
    const drift = (chosen == null ? 0.085 : 0.05) * rest;
    opened.camera = { ...camera, turn: camera.turn + (opened.spinSpeed + drift) * step };
    return;
  }
  flight.elapsed += step;
  const progress = smoothStep(flight.elapsed / flight.duration);
  opened.camera = cameraBetween(flight.from, flight.to, progress);
  if (flight.elapsed >= flight.duration) {
    opened.flight = null;
  }
}

function showChosen(id: string | null): void {
  viewState.focusedId = id;
  updateAddress();
  hideHint();
  changeLook({ captionId: id });
}
