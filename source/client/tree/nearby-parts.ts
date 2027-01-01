import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { WorldArea } from '#source/client/tree/world-area';
import { viewportElement, worldElement } from '#source/client/page/areas';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { takenContents } from '#source/client/tree/later-contents';
import { viewTransform } from '#source/client/tree/layout-store';
import { followView } from '#source/client/tree/view-followers';
import { viewSize } from '#source/client/tree/view-size';
import { MARGIN_IN_PIXELS } from '#source/client/tree/world-area';

const AWAY = 'away';
const SCREENS_AROUND = 1;
const MOST_SCREENS = 6;
const state: NearbyState = { area: null, parts: [], scrolled: { left: 0, top: 0 } };

export function readParts(): void {
  const elements = worldElement().querySelectorAll<HTMLElement | SVGElement>('[data-area]');
  state.area = null;
  state.parts = [...elements].map((element) => ({ area: areaOf(element), element }));
  showNearbyParts(false);
}

export function showPart(element: HTMLElement): void {
  element.classList.remove(AWAY);
  writeContents(element);
}

export function startNearbyParts(): void {
  followView(showNearbyParts);
  const viewport = viewportElement();
  viewport.addEventListener('scroll', () => {
    state.scrolled = { left: viewport.scrollLeft, top: viewport.scrollTop };
    showNearbyParts(false);
  });
}

function areaAround({ bottom, left, right, top }: WorldArea): WorldArea {
  const across = (right - left) * SCREENS_AROUND;
  const down = (bottom - top) * SCREENS_AROUND;
  return { bottom: bottom + down, left: left - across, right: right + across, top: top - down };
}

function areaOf({ dataset }: HTMLElement | SVGElement): WorldArea {
  const [left = 0, top = 0, right = 0, bottom = 0] = (dataset.area ?? '')
    .split(' ')
    .map((side) => numberFrom(side));
  return { bottom, left, right, top };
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
  const { area: before, parts } = state;
  const screen = screenArea();
  const isEnough =
    before != null && isAround(before, screen) && (shouldAnimate || !isTooLarge(before, screen));
  if (isEnough) {
    return;
  }
  const around = areaAround(screen);
  const area = shouldAnimate && before != null ? joinedArea(before, around) : around;
  state.area = area;
  for (const part of parts) {
    const isNear = isTouching(part.area, area);
    part.element.classList.toggle(AWAY, !isNear);
    if (isNear) {
      writeContents(part.element);
    }
  }
}

function writeContents(element: HTMLElement | SVGElement): void {
  const html = takenContents(element.dataset.contents ?? '');
  if (html != null) {
    element.insertAdjacentHTML('afterbegin', html);
  }
}

type NearbyState = {
  area: WorldArea | null;
  parts: ReadonlyArray<TreePart>;
  scrolled: ScrolledPlace;
};

type ScrolledPlace = { left: number; top: number };

type TreePart = { area: WorldArea; element: HTMLElement | SVGElement };
