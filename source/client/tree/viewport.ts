import type { Point } from '#source/client/motion/curves';
import type { ViewTransform } from '#source/client/tree/layout-store';
import type { Layout } from '#source/client/tree/layout-types';
import { viewState } from '#source/client/app/view-state';
import { treeArea } from '#source/client/controls/drawer-space';
import { clamp } from '#source/client/motion/easing';
import {
  isCanopyView,
  isReadingView,
  viewportElement,
  worldElement,
} from '#source/client/page/areas';
import { elementOf, isPhone } from '#source/client/page/dom';
import { textScale } from '#source/client/page/text-scale';
import { moveCamera, settleCamera } from '#source/client/tree/camera';
import { canopyFrame } from '#source/client/tree/canopy-framing';
import { cardSize } from '#source/client/tree/canopy-measures';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { generationColumnWidth } from '#source/client/tree/generation-bands';
import { currentLayout, viewTransform } from '#source/client/tree/layout-store';
import { LayoutMode } from '#source/client/tree/layout-types';
import { tellViewMoved } from '#source/client/tree/view-followers';
import { isMapView } from '#source/client/views/shown-view';

const FAR_SCALE = 0.6;
const LARGEST_SCALE = 2.5;
const PANEL_DELAY_IN_MILLISECONDS = 30;
const PANEL_MARGIN_IN_PIXELS = 10;
const SMALLEST_SCALE = 0.04;
const SMALLEST_VISIBLE_HEIGHT_IN_PIXELS = 40;
const framing: Framing = { beforePanel: null, frameFan: null };

export function applyViewTransform(shouldAnimate: boolean): void {
  followTransform(shouldAnimate);
  if (!shouldAnimate) {
    settleCamera();
  }
}

export function boundedScale(scale: number): number {
  return clamp(scale, SMALLEST_SCALE, LARGEST_SCALE);
}

function bottomReserve(): number {
  return isPhone() ? 64 : 60;
}

export function centerAbovePanel(id: string): void {
  const layout = currentLayout();
  const position = layout?.positions.get(id);
  if (layout == null || position == null || personPanel().hasAttribute('hidden')) {
    return;
  }
  const bounds = viewportElement().getBoundingClientRect();
  const center = centerOf(id, position);
  const { scale, x } = viewTransform;
  const onScreen = x + center.x * scale;
  const isStill = layout.mode === LayoutMode.FAN && onScreen > 50 && onScreen < bounds.width - 50;
  const next = {
    scale,
    x: isStill ? x : bounds.width / 2 - center.x * scale,
    y: heightAbovePanel(bounds) / 2 - center.y * scale,
  };
  if (isPhone()) {
    const before = viewBeforeCentering();
    const isVisible = isPointInside(center, before, bounds);
    framing.beforePanel = isVisible ? { before, during: { ...next }, layout } : null;
  }
  showView(next, true);
}

export function fitAll(): void {
  const layout = currentLayout();
  const { height, width } = viewportElement().getBoundingClientRect();
  if (layout == null || width === 0 || height === 0) {
    return;
  }
  const isReading = layout.mode === LayoutMode.READING;
  const reserved = isReading ? 0 : bottomReserve();
  const { worldHeight, worldWidth } = layout;
  const scaleBeside = (column: number): number => {
    const across = (width - 16 - column) / worldWidth;
    const down = (height - 16 - reserved) / worldHeight;
    return clamp(Math.min(across, down), SMALLEST_SCALE, 1.1 * textScale());
  };
  const column = generationColumnWidth(scaleBeside(generationColumnWidth(0)));
  const scale = scaleBeside(column);
  showView(
    {
      scale,
      x: (width + column - worldWidth * scale) / 2,
      y: (height - reserved - worldHeight * scale) / 2,
    },
    true,
  );
}

export function focusOnPerson(id: string): void {
  const layout = currentLayout();
  const position = layout?.positions.get(id);
  if (layout == null || position == null) {
    return;
  }
  const { height, width } = viewportElement().getBoundingClientRect();
  const center = centerOf(id, position);
  const scale = Math.max(viewTransform.scale, 0.9 * textScale());
  const middle = middleBesidePanel(width, (cardSize.width / 2) * scale);
  showView({ scale, x: middle - center.x * scale, y: height / 2 - center.y * scale }, true);
}

export function focusRoot(): void {
  if (currentLayout()?.positions.has(viewState.rootId) !== true) {
    return;
  }
  const canopy = currentCanopy();
  if (canopy == null) {
    framing.frameFan?.();
    return;
  }
  const area = treeArea();
  const column = generationColumnWidth(LARGEST_SCALE);
  const frame = canopyFrame(canopy, { ...area, width: area.width - column });
  if (frame != null) {
    showView({ ...frame, x: frame.x + column }, true);
  }
}

export function frameView(): void {
  const layout = currentLayout();
  if (layout == null || isReadingView() || isMapView()) {
    return;
  }
  const { selectedId } = viewState;
  if (selectedId != null && layout.positions.has(selectedId)) {
    showSelectedPerson();
  } else {
    focusRoot();
    revealHits();
  }
}

export function moveView(deltaX: number, deltaY: number, shouldAnimate: boolean): void {
  adjustView({ x: viewTransform.x + deltaX, y: viewTransform.y + deltaY });
  applyViewTransform(shouldAnimate);
}

export function restoreViewAfterPanel(): void {
  const isUntouched = isUntouchedSincePanel() && !personPanel().hasAttribute('hidden');
  const before = framing.beforePanel?.before;
  framing.beforePanel = null;
  if (before != null && isUntouched) {
    showView(before, true);
  }
}

export function revealHits(): void {
  const cards = [...worldElement().querySelectorAll<HTMLElement>('.card.legend-hit')];
  const ids = new Set(cards.map(({ dataset }) => dataset.id));
  const { height, width } = treeArea();
  const { scale, x, y } = viewTransform;
  const distances = (currentCanopy()?.placedPeople ?? [])
    .flatMap((placed) =>
      ids.has(placed.id)
        ? [
            {
              x: width / 2 - x - placed.x * scale,
              y: height / 2 - y - (placed.y + placed.height / 2) * scale,
            },
          ]
        : [],
    )
    .toSorted((one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y));
  const isAnyShown = distances.some(
    (distance) => Math.abs(distance.x) < width / 2 && Math.abs(distance.y) < height / 2,
  );
  const [nearest] = distances;
  if (nearest != null && !isAnyShown) {
    moveView(nearest.x, nearest.y, true);
  }
}

export function setFanFrame(frameFan: () => void): void {
  framing.frameFan = frameFan;
}

export function showSelectedPerson(): void {
  const { selectedId } = viewState;
  if (isReadingView() || selectedId == null) {
    return;
  }
  adjustView({ scale: Math.max(viewTransform.scale, readableScale()) });
  if (!isPhone()) {
    focusOnPerson(selectedId);
    return;
  }
  setTimeout(() => {
    if (viewState.selectedId != null) {
      centerAbovePanel(viewState.selectedId);
    }
  }, PANEL_DELAY_IN_MILLISECONDS);
}

export function showView(next: ViewTransform, shouldAnimate: boolean): void {
  Object.assign(viewTransform, next);
  followTransform(shouldAnimate);
}

export function viewScale(): number {
  return viewTransform.scale;
}

export function zoomAt(factor: number, x: number, y: number, shouldAnimate = false): void {
  const scale = boundedScale(viewTransform.scale * factor);
  showView(
    {
      scale,
      x: x - ((x - viewTransform.x) / viewTransform.scale) * scale,
      y: y - ((y - viewTransform.y) / viewTransform.scale) * scale,
    },
    shouldAnimate,
  );
}

export function zoomCenter(factor: number): void {
  const { height, width } = viewportElement().getBoundingClientRect();
  zoomAt(factor, width / 2, height / 2, true);
}

function adjustView(changes: Partial<ViewTransform>): void {
  const isUntouched = isUntouchedSincePanel();
  Object.assign(viewTransform, changes);
  if (isUntouched && framing.beforePanel != null) {
    framing.beforePanel.during = { ...viewTransform };
  }
}

function centerOf(id: string, { x, y }: Point): Point {
  const placed = currentCanopy()?.placedPeople.findLast((person) => person.id === id);
  return placed == null ? { x, y } : { x: placed.x, y: placed.y + placed.height / 2 };
}

function followTransform(shouldAnimate: boolean): void {
  const isFar = isCanopyView() && viewTransform.scale < FAR_SCALE * textScale();
  worldElement().classList.toggle('far', isFar);
  moveCamera(viewTransform, shouldAnimate);
  tellViewMoved(shouldAnimate);
}

function heightAbovePanel({ height, top }: DOMRect): number {
  const panel = personPanel();
  const panelTop = isPhone() ? innerHeight - panel.offsetHeight : panel.getBoundingClientRect().top;
  const visible = Math.min(height, panelTop - top);
  return visible <= SMALLEST_VISIBLE_HEIGHT_IN_PIXELS ? height / 2 : visible;
}

function isPointInside({ x, y }: Point, view: ViewTransform, { height, width }: DOMRect): boolean {
  const left = view.x + x * view.scale;
  const top = view.y + y * view.scale;
  return left > 0 && left < width && top > 0 && top < height;
}

function isUntouchedSincePanel(): boolean {
  const { beforePanel } = framing;
  if (beforePanel == null || beforePanel.layout !== currentLayout()) {
    return false;
  }
  const { scale, x, y } = beforePanel.during;
  return viewTransform.scale === scale && viewTransform.x === x && viewTransform.y === y;
}

function middleBesidePanel(width: number, halfCard: number): number {
  const panel = personPanel();
  const middle = width / 2;
  if (isPhone() || panel.hasAttribute('hidden')) {
    return middle;
  }
  const freeWidth = width - panel.offsetWidth - PANEL_MARGIN_IN_PIXELS;
  const isHidingCard = freeWidth > 0 && middle + halfCard > freeWidth;
  return isHidingCard ? freeWidth / 2 : middle;
}

function personPanel(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}

function readableScale(): number {
  const { width } = viewportElement().getBoundingClientRect();
  return isCanopyView() ? Math.min(1, (width - 8) / 368) * textScale() : 0.01;
}

function viewBeforeCentering(): ViewTransform {
  const { beforePanel } = framing;
  return beforePanel != null && isUntouchedSincePanel() ? beforePanel.before : { ...viewTransform };
}

type Framing = { beforePanel: ViewBeforePanel | null; frameFan: (() => void) | null };

type ViewBeforePanel = { before: ViewTransform; during: ViewTransform; layout: Layout };
