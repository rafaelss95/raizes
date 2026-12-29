import type { TreeGraphics } from '#source/client/scenes/tree-3d/graphics';
import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { wholeView } from '#source/client/scenes/tree-3d/camera';
import { drawTree } from '#source/client/scenes/tree-3d/draw-tree';
import { preparedGraphics, releaseGraphics } from '#source/client/scenes/tree-3d/graphics';
import {
  currentTree,
  forgetTree,
  isTreeShown,
  rememberTree,
  treeScreen,
  treeViewer,
} from '#source/client/scenes/tree-3d/open-tree';
import { skies, skyAt } from '#source/client/scenes/tree-3d/sky';
import { chooseInTree, flyTo, hideHint, runTree } from '#source/client/scenes/tree-3d/tree-flight';
import { startTreeGestures } from '#source/client/scenes/tree-3d/tree-gestures';
import { buildTree3D } from '#source/client/scenes/tree-3d/tree-shape';
import { deviceLimitText } from '#source/client/texts/tree-3d-texts';

const DIMENSION_COUNT = 3;
const HINT_LEAD_IN_SECONDS = 0.4;
const SECOND_IN_MILLISECONDS = 1000;
const opening: Opening = { closing: null, focusBefore: null, hintTimer: 0 };

export function closeTree3D(): void {
  const viewer = treeViewer();
  if (!isTreeShown() || opening.closing != null) {
    return;
  }
  closedWindow(WindowName.TREE_3D);
  if (isMotionReduced()) {
    releaseTree();
  } else {
    const closing = viewer.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 260,
      easing: 'ease-in',
    });
    opening.closing = closing;
    closing.addEventListener('finish', () => {
      if (opening.closing === closing) {
        releaseTree();
      }
    });
  }
  const { focusBefore } = opening;
  if (focusBefore instanceof HTMLElement && focusBefore.isConnected) {
    focusBefore.focus({ preventScroll: true });
  }
}

export function isTree3DOpen(): boolean {
  return isTreeShown();
}

export function startTree3D(): void {
  registerPageActions({ openTree3D });
  registerWindow(WindowName.TREE_3D, {
    close: closeTree3D,
    open: (id) => {
      openTree3D(id);
    },
  });
  startTreeGestures(closeTree3D);
}

function graphicsFor(tree: Tree3D): TreeGraphics | null {
  const canvas = treeViewer().querySelector<HTMLCanvasElement>('.tree-scene');
  try {
    return canvas == null ? null : preparedGraphics(canvas, tree);
  } catch {
    return null;
  }
}

function openTree3D(id: string | null): void {
  const viewer = treeViewer();
  if (!viewer.contains(document.activeElement)) {
    opening.focusBefore = document.activeElement;
  }
  if (currentTree() != null || opening.closing != null) {
    releaseTree();
  }
  viewer.hidden = false;
  const tree = buildTree3D(viewState.rootId);
  const graphics = graphicsFor(tree);
  if (graphics == null) {
    viewer.hidden = true;
    pageAction('showNotice')(deviceLimitText(DIMENSION_COUNT));
    return;
  }
  rememberTree(tree, graphics);
  openedWindow(WindowName.TREE_3D);
  viewer.classList.toggle('daytime', skyAt(new Date()) === skies.day);
  elementOf('tree-3d-caption', HTMLElement).hidden = true;
  hideHint();
  viewer.focus({ preventScroll: true });
  const isRequested = tree.people.some((person) => person.id === id);
  if (isMotionReduced()) {
    showStill(tree, isRequested ? id : null);
    return;
  }
  viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
  if (isRequested) {
    showGrown(tree, id);
  } else {
    showGrowing(tree);
  }
}

function releaseTree(): void {
  const viewer = treeViewer();
  const opened = currentTree();
  opening.closing = null;
  clearTimeout(opening.hintTimer);
  if (opened != null) {
    cancelAnimationFrame(opened.request);
    releaseGraphics(opened.graphics);
  }
  forgetTree();
  viewer.hidden = true;
  const canvas = viewer.querySelector('.tree-scene');
  canvas?.replaceWith(canvas.cloneNode());
}

function showGrowing(tree: Tree3D): void {
  flyTo({ ...wholeView(tree, treeScreen()), turn: 0 }, tree.growthEnd + 0.6);
  clearTimeout(opening.hintTimer);
  opening.hintTimer = Number(
    setTimeout(showHint, (tree.growthEnd - HINT_LEAD_IN_SECONDS) * SECOND_IN_MILLISECONDS),
  );
  startFrames();
}

function showGrown(tree: Tree3D, id: string | null): void {
  const opened = currentTree();
  if (opened != null) {
    opened.growth = tree.growthEnd;
    opened.camera = { ...wholeView(tree, treeScreen()), turn: -0.9 };
  }
  chooseInTree(id);
  startFrames();
}

function showHint(): void {
  elementOf('tree-3d-hint', HTMLElement).classList.add('visible');
}

function showStill(tree: Tree3D, id: string | null): void {
  const opened = currentTree();
  if (opened != null) {
    opened.growth = tree.growthEnd + 2;
    opened.camera = { ...wholeView(tree, treeScreen()), turn: 0 };
  }
  showHint();
  if (id == null) {
    drawTree();
  } else {
    chooseInTree(id);
  }
}

function startFrames(): void {
  const opened = currentTree();
  if (opened != null) {
    opened.request = requestAnimationFrame(runTree);
  }
}

type Opening = { closing: Animation | null; focusBefore: Element | null; hintTimer: number };
