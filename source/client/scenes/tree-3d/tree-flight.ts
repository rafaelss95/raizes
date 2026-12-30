import type { Camera } from '#source/client/scenes/tree-3d/camera';
import type { TreePerson } from '#source/client/scenes/tree-3d/tree-types';
import { openedWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { roleInList } from '#source/client/family/people-list';
import { SMOOTH_EASING, clamp, smoothStep } from '#source/client/motion/easing';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { cameraBetween, nearestAngle, wholeView } from '#source/client/scenes/tree-3d/camera';
import { drawTree } from '#source/client/scenes/tree-3d/draw-tree';
import { currentTree, isTreeShown, treeScreen } from '#source/client/scenes/tree-3d/open-tree';
import { added } from '#source/client/scenes/tree-3d/vectors';

const REST_IN_MILLISECONDS = 4500;

export function chooseInTree(id: string | null): void {
  const opened = currentTree();
  const chosen = opened?.tree.people.find((person) => person.id === id) ?? null;
  const isClosing = !openWindows().has(WindowName.TREE_3D);
  if (opened == null || isClosing || (id != null && chosen == null)) {
    return;
  }
  opened.chosen = chosen;
  openedWindow(WindowName.TREE_3D, chosen?.id);
  hideHint();
  elementOf('tree-3d-caption', HTMLElement).hidden = chosen == null;
  if (chosen == null) {
    flyTo(wholeView(opened.tree, treeScreen()), 1.5);
    return;
  }
  showCaption(chosen.id);
  flyTo(cameraNear(chosen, opened.camera), 1.7);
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
  elementOf('tree-3d-hint', HTMLElement).classList.remove('visible');
}

export function runTree(now: number): void {
  const opened = currentTree();
  if (opened == null || !isTreeShown()) {
    return;
  }
  const elapsed = (now - opened.lastFrameAt) / 1000;
  const step = clamp(elapsed, 0, 0.05);
  opened.lastFrameAt = now;
  opened.clock += step;
  opened.growth += step;
  keepFluid(elapsed);
  moveCamera(now, step);
  drawTree();
  opened.request = requestAnimationFrame(runTree);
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

function showCaption(id: string): void {
  const person = personOf(id);
  const role = roleInList(id);
  const kinship = role.length === 0 ? kinshipWithName(viewState.rootId, id) : role;
  elementOf('tree-3d-name', HTMLElement).textContent = person.name;
  elementOf('tree-3d-role', HTMLElement).innerHTML = withCrossIcon(
    [kinship, cardYears(person)].filter((part) => part.length > 0).join(' · '),
  );
  if (!isMotionReduced()) {
    elementOf('tree-3d-caption', HTMLElement).animate(
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: SMOOTH_EASING },
    );
  }
}
