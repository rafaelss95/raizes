import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { clamp } from '#source/client/motion/easing';
import { viewportElement } from '#source/client/page/areas';
import { elementOf } from '#source/client/page/dom';
import { isGrouped } from '#source/client/tree/canopy-items';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { viewTransform } from '#source/client/tree/layout-store';
import { followView } from '#source/client/tree/view-followers';
import { showView } from '#source/client/tree/viewport';

const largestSize = { height: 104, width: 150 };
const LINGER_IN_MILLISECONDS = 2500;
const state: MinimapState = {
  hideTimer: null,
  pointerId: null,
  scale: 0,
  view: { height: 0, width: 0 },
};

export function drawMinimap({
  groundY,
  placedPeople,
  worldHeight,
  worldWidth,
}: CanopyLayout): void {
  state.scale = Math.min(largestSize.width / worldWidth, largestSize.height / worldHeight);
  readViewSize();
  const { style } = minimapElement();
  style.width = `${worldWidth * state.scale}px`;
  style.height = `${worldHeight * state.scale}px`;
  const root = placedPeople.find((placed) => placed.level === 0 && !isGrouped(placed));
  const trunk =
    root == null
      ? ''
      : `<path class="minimap-trunk" d="M${root.x - 20} ${root.y}h40V${groundY}h-40z"/>`;
  const cards = placedPeople.map(
    ({ height, side, width, x, y }) =>
      `<rect class="minimap-card" data-family-side="${side}" x="${x - width / 2}" y="${y}" width="${width}" height="${height}"/>`,
  );
  elementOf('minimap-tree', SVGElement).setAttribute('viewBox', `0 0 ${worldWidth} ${worldHeight}`);
  elementOf('minimap-tree', SVGElement).innerHTML = `${trunk}${cards.join('')}`;
}

export function showMinimap(): void {
  const { classList } = minimapElement();
  classList.add('in-use');
  if (state.hideTimer != null) {
    clearTimeout(state.hideTimer);
  }
  state.hideTimer = setTimeout(() => {
    state.hideTimer = null;
    classList.remove('in-use');
  }, LINGER_IN_MILLISECONDS);
}

export function startMinimap(): void {
  const minimap = minimapElement();
  followView(placeFrame);
  new ResizeObserver(() => {
    readViewSize();
    placeFrame(false);
  }).observe(viewportElement());
  minimap.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    state.pointerId = event.pointerId;
    minimap.setPointerCapture(event.pointerId);
    goTo(event, true);
  });
  minimap.addEventListener('pointermove', (event) => {
    if (event.pointerId === state.pointerId) {
      goTo(event, false);
    }
  });
  for (const type of ['pointercancel', 'pointerup'] as const) {
    minimap.addEventListener(type, () => {
      state.pointerId = null;
    });
  }
}

function goTo({ clientX, clientY }: PointerEvent, shouldAnimate: boolean): void {
  const layout = currentCanopy();
  if (layout == null) {
    return;
  }
  const { height, width } = state.view;
  const { left, top } = elementOf('minimap-tree', SVGElement).getBoundingClientRect();
  const { scale } = viewTransform;
  const x = clamp((clientX - left) / state.scale, 0, layout.worldWidth);
  const y = clamp((clientY - top) / state.scale, 0, layout.worldHeight);
  showView({ scale, x: width / 2 - x * scale, y: height / 2 - y * scale }, shouldAnimate);
  showMinimap();
}

function minimapElement(): HTMLElement {
  return elementOf('minimap', HTMLElement);
}

function placeFrame(shouldAnimate: boolean): void {
  const layout = currentCanopy();
  if (layout == null) {
    return;
  }
  const { height, width } = state.view;
  const { scale, x, y } = viewTransform;
  const left = clamp(-x / scale, 0, layout.worldWidth);
  const top = clamp(-y / scale, 0, layout.worldHeight);
  const right = clamp((width - x) / scale, 0, layout.worldWidth);
  const bottom = clamp((height - y) / scale, 0, layout.worldHeight);
  const isWhole = right - left >= layout.worldWidth && bottom - top >= layout.worldHeight;
  minimapElement().classList.toggle('whole', isWhole);
  const { classList, style } = elementOf('minimap-frame', HTMLElement);
  classList.toggle('still', !shouldAnimate);
  style.transform = `translate(${left * state.scale}px,${top * state.scale}px)`;
  style.width = `${(right - left) * state.scale}px`;
  style.height = `${(bottom - top) * state.scale}px`;
}

function readViewSize(): void {
  const { height, width } = viewportElement().getBoundingClientRect();
  state.view = { height, width };
}

type MinimapState = {
  hideTimer: ReturnType<typeof setTimeout> | null;
  pointerId: number | null;
  scale: number;
  view: ViewSize;
};

type ViewSize = { height: number; width: number };
