import { pageAction } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { filtersState } from '#source/client/controls/filters-state';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { isDrawingView } from '#source/client/page/areas';
import { elementOf, isMotionReduced, isPhone } from '#source/client/page/dom';

const DRAWER_GAP_IN_PIXELS = 12;
const MINIMUM_TREE_HEIGHT_IN_PIXELS = 200;
const SETTLE_TIME_IN_MILLISECONDS = 500;
const drawerMoves = { isViewTouched: false, lastMoveAt: Number.NEGATIVE_INFINITY };

export function didDrawerJustMove(): boolean {
  return performance.now() - drawerMoves.lastMoveAt < SETTLE_TIME_IN_MILLISECONDS;
}

export function freeTreeHeight(treeHeight: number, coveredHeight: number): number {
  const coverable = Math.max(0, treeHeight - MINIMUM_TREE_HEIGHT_IN_PIXELS);
  return treeHeight - Math.min(coveredHeight, coverable);
}

export function isDrawerOpen(): boolean {
  return filtersState.current().isOpen;
}

export function makeRoomForDrawer(): void {
  drawerMoves.lastMoveAt = performance.now();
  const views = elementOf('views', HTMLElement);
  const viewport = elementOf('viewport', HTMLElement);
  const barLeft = views.getBoundingClientRect().left;
  const treeLeft = viewport.getBoundingClientRect().left;
  reserveDrawerSpace();
  slideFrom(barLeft - views.getBoundingClientRect().left);
  if (!isDrawingView()) {
    return;
  }
  pageAction('moveView')(treeLeft - viewport.getBoundingClientRect().left, 0, false);
  if (!drawerMoves.isViewTouched || viewState.view === ViewId.FAN) {
    pageAction('frameView')();
  }
}

export function releaseView(): void {
  drawerMoves.isViewTouched = false;
}

export function startDrawerSpace(): void {
  const viewport = elementOf('viewport', HTMLElement);
  viewport.addEventListener('click', keepView);
  viewport.addEventListener('pointermove', (event) => {
    if (event.buttons > 0) {
      keepView();
    }
  });
  viewport.addEventListener('wheel', keepView, { passive: true });
  addEventListener('resize', reserveDrawerSpace);
}

export function treeArea(): TreeArea {
  const { bottom, height, left, top, width } = elementOf(
    'viewport',
    HTMLElement,
  ).getBoundingClientRect();
  const isCoverable = isPhone() && isDrawerOpen();
  const coveredHeight = isCoverable ? Math.max(0, bottom - innerHeight + drawerSize().height) : 0;
  return {
    height: freeTreeHeight(height, coveredHeight),
    isCovered: coveredHeight > 0,
    left,
    top,
    width,
  };
}

function drawerSize(): DrawerSize {
  const drawer = document.querySelector<HTMLElement>('[data-element="filters-drawer"]');
  return { height: drawer?.offsetHeight ?? 0, width: drawer?.offsetWidth ?? 0 };
}

function keepView(): void {
  drawerMoves.isViewTouched = true;
}

function reserveDrawerSpace(): void {
  const drawer = drawerSize();
  const isOpen = isDrawerOpen();
  const { classList, style } = document.documentElement;
  classList.toggle('with-filters', isOpen);
  const height = isOpen && isPhone() ? drawer.height : 0;
  const treeLeft = elementOf('tab-tree', HTMLElement).getBoundingClientRect().left;
  const width =
    isOpen && !isPhone() ? Math.max(0, drawer.width + DRAWER_GAP_IN_PIXELS - treeLeft) : 0;
  style.setProperty('--filters-height', `${String(height)}px`);
  style.setProperty('--filters-width', `${String(width)}px`);
}

function slideFrom(distance: number): void {
  if (distance === 0 || isMotionReduced()) {
    return;
  }
  for (const id of ['views', 'reading-pane', 'family-map', 'tree-3d']) {
    elementOf(id, HTMLElement).animate(
      [{ transform: `translateX(${String(distance)}px)` }, { transform: 'none' }],
      { duration: 300, easing: SMOOTH_EASING },
    );
  }
}

type DrawerSize = { height: number; width: number };

export type TreeArea = {
  height: number;
  isCovered: boolean;
  left: number;
  top: number;
  width: number;
};
