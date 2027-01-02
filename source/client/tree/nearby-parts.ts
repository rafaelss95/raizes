import type { WorldArea } from '#source/client/tree/world-area';
import { viewportElement } from '#source/client/page/areas';
import { partsOf } from '#source/client/tree/canopy-scene';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { changeMarks, currentScene } from '#source/client/tree/canopy-world';
import { viewTransform } from '#source/client/tree/layout-store';
import { Nearness } from '#source/client/tree/scene-part';
import { followView } from '#source/client/tree/view-followers';
import { viewSize } from '#source/client/tree/view-size';
import { MARGIN_IN_PIXELS } from '#source/client/tree/world-area';

const SCREENS_AROUND = 1;
const MOST_SCREENS = 6;
const state: NearbyState = {
  area: null,
  keptKeys: new Set(),
  nearnessByKey: new Map(),
  scrolled: { left: 0, top: 0 },
};

export function keepNear(keys: ReadonlySet<string>): void {
  state.keptKeys = keys;
  writeNearness();
}

export function startNearbyParts(): void {
  followView(showNearbyParts);
  const viewport = viewportElement();
  viewport.addEventListener('scroll', () => {
    state.scrolled = { left: viewport.scrollLeft, top: viewport.scrollTop };
    showNearbyParts(false);
  });
}

export function watchScene(): void {
  Object.assign(state, { area: null, keptKeys: new Set(), nearnessByKey: new Map() });
  showNearbyParts(false);
}

function areaAround({ bottom, left, right, top }: WorldArea): WorldArea {
  const across = (right - left) * SCREENS_AROUND;
  const down = (bottom - top) * SCREENS_AROUND;
  return { bottom: bottom + down, left: left - across, right: right + across, top: top - down };
}

function isAround(area: WorldArea, screen: WorldArea): boolean {
  return (
    area.left <= screen.left &&
    area.right >= screen.right &&
    area.top <= screen.top &&
    area.bottom >= screen.bottom
  );
}

function isTooLarge(area: WorldArea, screen: WorldArea): boolean {
  return area.right - area.left > (screen.right - screen.left) * MOST_SCREENS;
}

function isTouching(one: WorldArea, other: WorldArea): boolean {
  return (
    one.right >= other.left &&
    one.left <= other.right &&
    one.bottom >= other.top &&
    one.top <= other.bottom
  );
}

function joinedArea(one: WorldArea, other: WorldArea): WorldArea {
  return {
    bottom: Math.max(one.bottom, other.bottom),
    left: Math.min(one.left, other.left),
    right: Math.max(one.right, other.right),
    top: Math.min(one.top, other.top),
  };
}

function screenArea(): WorldArea {
  const { height, width } = viewSize();
  const { scale } = viewTransform;
  const left = (state.scrolled.left - viewTransform.x) / scale;
  const top = (state.scrolled.top - viewTransform.y) / scale;
  return {
    bottom: top + height / scale + MARGIN_IN_PIXELS,
    left: left - MARGIN_IN_PIXELS,
    right: left + width / scale + MARGIN_IN_PIXELS,
    top: top - MARGIN_IN_PIXELS,
  };
}

function showNearbyParts(shouldAnimate: boolean): void {
  if (currentCanopy() == null) {
    return;
  }
  const { area: before } = state;
  const screen = screenArea();
  const isEnough =
    before != null && isAround(before, screen) && (shouldAnimate || !isTooLarge(before, screen));
  if (isEnough) {
    return;
  }
  const around = areaAround(screen);
  const area = shouldAnimate && before != null ? joinedArea(before, around) : around;
  state.area = area;
  state.keptKeys = new Set();
  writeNearness();
}

function writeNearness(): void {
  const { area, keptKeys, nearnessByKey } = state;
  const scene = currentScene();
  if (area == null || scene == null) {
    return;
  }
  const next = new Map<string, Nearness>();
  for (const { area: partArea, key } of partsOf(scene)) {
    if (keptKeys.has(key) || isTouching(partArea, area)) {
      next.set(key, Nearness.NEAR);
    } else if (nearnessByKey.has(key)) {
      next.set(key, Nearness.RESTING);
    }
  }
  state.nearnessByKey = next;
  changeMarks({ nearnessByKey: next });
}

type NearbyState = {
  area: WorldArea | null;
  keptKeys: ReadonlySet<string>;
  nearnessByKey: ReadonlyMap<string, Nearness>;
  scrolled: ScrolledPlace;
};

type ScrolledPlace = { left: number; top: number };
