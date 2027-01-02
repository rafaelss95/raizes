import type { FanLayout } from '#source/client/views/fan-layout';
import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { showIn } from '#source/client/app/react-root';
import { viewState } from '#source/client/app/view-state';
import { treeArea } from '#source/client/controls/drawer-space';
import { worldElement } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { inRem, textScale } from '#source/client/page/text-scale';
import { viewTransform } from '#source/client/tree/layout-store';
import { applyViewTransform, setFanFrame } from '#source/client/tree/viewport';
import { HALF } from '#source/client/views/center';
import { fanFamilies, toggleFanFamily } from '#source/client/views/fan-families';
import { fanLayout, sizeText } from '#source/client/views/fan-layout';
import { drawnFan, setDrawnFan } from '#source/client/views/fan-store';
import { askForViewDrawings } from '#source/client/views/view-drawings';

const FAMILIES_ID = 'fan-families';
const FAMILIES_PIXELS = 52;
const TOP_PIXELS = 8;
const treeClasses = ['canopy', 'far', 'lines', 'tree-mode'];

export function frameFan(): void {
  const { height, width } = treeArea();
  const fan = drawnFan();
  if (width === 0 || fan == null) {
    return;
  }
  if (fan.measuredSize !== sizeText(treeArea())) {
    renderFan(true);
    return;
  }
  const { isUpright, worldHeight, worldWidth } = fan;
  viewTransform.scale = 1;
  viewTransform.x = isUpright ? 0 : (width - worldWidth) * HALF;
  viewTransform.y = isUpright
    ? (height - worldHeight) * HALF
    : Math.max(TOP_PIXELS, (height - FAMILIES_PIXELS * textScale() - worldHeight) * HALF);
  applyViewTransform(true);
}

export function highlightFanFamilies(): void {
  const layout = drawnFan();
  if (layout == null) {
    return;
  }
  const look = { layout, litIds: fanFamilies().litIds, selectedId: viewState.selectedId };
  const drawings = askForViewDrawings();
  showIn(worldElement(), drawings?.fan(look));
  showIn(familiesElement(), drawings?.fanFamilies(look));
}

export function renderFan(shouldRefit: boolean): void {
  const layout = fanLayout(viewState.rootId);
  setDrawnFan(layout);
  sizeWorld(layout);
  highlightFanFamilies();
  if (shouldRefit) {
    frameFan();
  } else {
    applyViewTransform(false);
  }
}

export function startFanView(): void {
  setFanFrame(frameFan);
  familiesElement().addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('.fan-family') : null;
    const grandparent = button?.dataset.grandparent;
    if (grandparent == null) {
      return;
    }
    toggleFanFamily(grandparent);
    pageAction('syncControls')();
    highlightFanFamilies();
    pageAction('updateFiltersBadge')();
    updateAddress();
  });
}

function familiesElement(): HTMLElement {
  return elementOf(FAMILIES_ID, HTMLElement);
}

function sizeWorld(layout: FanLayout): void {
  const world = worldElement();
  world.classList.remove(...treeClasses);
  world.style.width = inRem(layout.worldWidth);
  world.style.height = inRem(layout.worldHeight);
}
