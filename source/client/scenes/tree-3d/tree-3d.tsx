import type { Tree3D } from '#source/client/scenes/tree-3d/tree-types';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { MotionScope } from '#source/client/design-system/motion-scope';
import { TreeScreen } from '#source/client/features/tree-3d/tree-screen';
import { isMotionReduced } from '#source/client/page/dom';
import { wholeView } from '#source/client/scenes/tree-3d/camera';
import { drawTree } from '#source/client/scenes/tree-3d/draw-tree';
import {
  changeLook,
  currentTree,
  forgetTree,
  isTreeShown,
  rememberTree,
  treeScreen,
  treeViewer,
} from '#source/client/scenes/tree-3d/open-tree';
import { skies, skyAt } from '#source/client/scenes/tree-3d/sky';
import { chooseInTree, flyTo } from '#source/client/scenes/tree-3d/tree-flight';
import { redrawStill, startTreeGestures } from '#source/client/scenes/tree-3d/tree-gestures';
import { treeParts } from '#source/client/scenes/tree-3d/tree-parts';
import { buildTree3D } from '#source/client/scenes/tree-3d/tree-shape';
import { deviceLimitText } from '#source/client/texts/tree-3d-texts';
import { isInFilters } from '#source/client/views/generation-levels';
import { isTree3DView } from '#source/client/views/shown-view';

const DIMENSION_COUNT = 3;
const HINT_LEAD_IN_SECONDS = 0.4;
const SECOND_IN_MILLISECONDS = 1000;
const growing = { hintTimer: 0 };

export function startTree3D(): void {
  registerPageActions({ openTree3D, renderTree3D, showInTree3D });
  startTreeGestures();
  showIn(
    treeViewer(),
    <MotionScope>
      <TreeScreen onFail={giveUpTree} />
    </MotionScope>,
  );
  new ResizeObserver(followSize).observe(treeViewer());
}

function followSize(): void {
  if (!isTreeShown()) {
    releaseTree();
  } else if (currentTree()?.flight == null) {
    redrawStill();
  }
}

export function giveUpTree(): void {
  releaseTree();
  pageAction('switchView')(ViewId.CANOPY, true);
  pageAction('showNotice')(deviceLimitText(DIMENSION_COUNT));
}

function growTree(): void {
  const { focusedId, rootId } = viewState;
  releaseTree();
  const tree = buildTree3D(rootId);
  rememberTree({ parts: treeParts(tree), rootId, tree });
  hideFilteredPeople();
  changeLook({ captionId: null, isDaytime: skyAt(new Date()) === skies.day, isHintShown: false });
  const chosenId = tree.people.find(({ id }) => id === focusedId)?.id ?? null;
  viewState.focusedId = chosenId;
  drawTree();
  if (isMotionReduced()) {
    showStill(tree, chosenId);
  } else if (chosenId == null) {
    showGrowing(tree);
  } else {
    showGrown(tree, chosenId);
  }
}

function hideFilteredPeople(): void {
  const opened = currentTree();
  if (opened != null) {
    const { people } = opened.tree;
    opened.hiddenIds = new Set(people.flatMap(({ id }) => (isInFilters(id) ? [] : [id])));
  }
}

function openTree3D(id: string): void {
  if (!isTree3DView()) {
    viewState.selectedId = id;
    pageAction('switchView')(ViewId.TREE_3D, true);
  }
  pageAction('openPerson')(id);
}

function releaseTree(): void {
  clearTimeout(growing.hintTimer);
  forgetTree();
}

function renderTree3D(): void {
  if (!isTree3DView()) {
    return;
  }
  const opened = currentTree();
  if (opened?.rootId !== viewState.rootId) {
    growTree();
    return;
  }
  hideFilteredPeople();
  if ((opened.chosen?.id ?? null) !== viewState.focusedId) {
    chooseInTree(viewState.focusedId);
  }
  drawTree();
}

function showGrowing(tree: Tree3D): void {
  flyTo({ ...wholeView(tree, treeScreen()), turn: 0 }, tree.growthEnd + 0.6);
  growing.hintTimer = Number(
    setTimeout(showHint, (tree.growthEnd - HINT_LEAD_IN_SECONDS) * SECOND_IN_MILLISECONDS),
  );
}

function showGrown(tree: Tree3D, id: string): void {
  const opened = currentTree();
  if (opened != null) {
    opened.growth = tree.growthEnd;
    opened.camera = { ...wholeView(tree, treeScreen()), turn: -0.9 };
  }
  chooseInTree(id);
}

function showHint(): void {
  changeLook({ isHintShown: true });
}

function showInTree3D(id: string): void {
  const opened = currentTree();
  if (opened?.tree.people.some((person) => person.id === id) !== true) {
    pageAction('selectPerson')(id);
    return;
  }
  clearTimeout(growing.hintTimer);
  opened.growth = Math.max(opened.growth, opened.tree.growthEnd);
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
  chooseInTree(id);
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
