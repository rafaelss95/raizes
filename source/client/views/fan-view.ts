import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FanLayout } from '#source/client/views/fan-layout';
import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { treeArea } from '#source/client/controls/drawer-space';
import { isKeptByFilters, isMatch, isTreeFiltered } from '#source/client/controls/tree-matches';
import { worldElement } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { inRem, textScale } from '#source/client/page/text-scale';
import { fanSvg } from '#source/client/tree/fan/fan-drawing';
import { viewTransform } from '#source/client/tree/layout-store';
import { applyViewTransform, setFanFrame } from '#source/client/tree/viewport';
import { HALF } from '#source/client/views/center';
import { fanFamilies, fanFamiliesHtml, toggleFanFamily } from '#source/client/views/fan-families';
import { fanLayout, sizeText } from '#source/client/views/fan-layout';
import { drawnFan, setDrawnFan } from '#source/client/views/fan-store';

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
  const { grandparents, litIds } = fanFamilies();
  const isEveryone = litIds.length === grandparents.length;
  const quarters = drawnFan()?.grandparents ?? [];
  for (const slice of worldElement().querySelectorAll<SVGElement>('.fan-slice')) {
    const ids = (slice.dataset.quarters?.split(' ') ?? []).map(
      (index) => quarters[numberFrom(index)],
    );
    const isLit = isEveryone || ids.some((id) => id != null && litIds.includes(id));
    slice.classList.toggle('dimmed', !isLit);
    filterSlice(slice);
  }
  for (const button of familiesElement().querySelectorAll<HTMLElement>('.fan-family')) {
    const { grandparent } = button.dataset;
    const isPressed = grandparent != null && litIds.includes(grandparent);
    button.setAttribute('aria-pressed', String(isPressed));
  }
}

export function highlightSector(): void {
  for (const sector of worldElement().querySelectorAll<SVGElement>('.sector')) {
    const { id } = sector.dataset;
    const isSelected = id != null && id === viewState.selectedId;
    sector.classList.toggle('selected', isSelected);
    if (isSelected) {
      const slice = sector.closest('.fan-slice') ?? sector;
      slice.parentNode?.append(slice);
    }
  }
}

export function renderFan(shouldRefit: boolean): void {
  const layout = fanLayout(viewState.rootId);
  setDrawnFan(layout);
  drawFan(layout);
  highlightFanFamilies();
  highlightSector();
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

function filterSlice(slice: SVGElement): void {
  const id = slice.querySelector<SVGElement>('.sector[data-id]')?.dataset.id;
  const isKept = id == null ? !isTreeFiltered() : isKeptByFilters(id);
  slice.classList.toggle('left-out', !isKept);
  slice.classList.toggle('on-the-way', isKept && id != null && !isMatch(id));
}

function drawFan(layout: FanLayout): void {
  const world = worldElement();
  world.classList.remove(...treeClasses);
  world.style.width = inRem(layout.worldWidth);
  world.style.height = inRem(layout.worldHeight);
  world.innerHTML = fanSvg(layout);
  familiesElement().innerHTML = fanFamiliesHtml(layout.grandparents);
}

function familiesElement(): HTMLElement {
  return elementOf(FAMILIES_ID, HTMLElement);
}
