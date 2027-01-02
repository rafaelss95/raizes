import type { Family } from '#source/client/family/family-types';
import type { CanopyScene } from '#source/client/tree/canopy-scene';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { LayoutPosition } from '#source/client/tree/layout-types';
import type { WorldArea } from '#source/client/tree/world-area';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { treeArea } from '#source/client/controls/drawer-space';
import { treeFilterKey } from '#source/client/controls/tree-matches';
import { springEasing } from '#source/client/design-system/easing';
import { playMotion } from '#source/client/design-system/element-motion';
import { family } from '#source/client/family/family-store';
import { ancestorDepths } from '#source/client/family/relatives';
import { isCanopyView, worldElement } from '#source/client/page/areas';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { inRem } from '#source/client/page/text-scale';
import { treeCopy } from '#source/client/texts/tree-texts';
import { frameWithItems } from '#source/client/tree/canopy-framing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { isLinesView, openGenerationCount } from '#source/client/tree/canopy-measures';
import { canopyScene, partsOf } from '#source/client/tree/canopy-scene';
import {
  budKey,
  chosenBuds,
  currentCanopy,
  setCurrentCanopy,
} from '#source/client/tree/canopy-store';
import { LimbKind } from '#source/client/tree/canopy-types';
import { currentScene, drawOnce, setScene } from '#source/client/tree/canopy-world';
import { unionMarks } from '#source/client/tree/couples';
import {
  drawGenerationBands,
  generationColumnWidth,
  startGenerationBands,
} from '#source/client/tree/generation-bands';
import { drawnKeys, growCanopy } from '#source/client/tree/grow-canopy';
import { updateHighlight } from '#source/client/tree/highlight';
import { viewTransform } from '#source/client/tree/layout-store';
import { seededRandom } from '#source/client/tree/leaf-spray';
import { tagKey } from '#source/client/tree/link-tags';
import { drawMinimap, showMinimap, startMinimap } from '#source/client/tree/minimap';
import { keepNear, startNearbyParts, watchScene } from '#source/client/tree/nearby-parts';
import { showNewcomers } from '#source/client/tree/newcomers';
import { readViewSize } from '#source/client/tree/view-size';
import {
  applyViewTransform,
  fitAll,
  focusRoot,
  frameView,
  showView,
} from '#source/client/tree/viewport';
import { areaOnScreen, isInArea } from '#source/client/tree/world-area';

const MOST_LIMBS_TO_PERSON = 14;
let lastLayout: RememberedLayout | null = null;
const moveTiming = { duration: 460 };

export function growTo(id: string): boolean {
  for (let turn = 0; turn < MOST_LIMBS_TO_PERSON; turn += 1) {
    const { buds, positions } = layoutOfView();
    if (positions.has(id)) {
      return true;
    }
    const bud = buds.find(({ isOpen, reach }) => !isOpen && reach.has(id));
    if (bud == null) {
      return false;
    }
    chosenBuds().set(bud.key, true);
  }
  return isPersonInCanopy(id);
}

export function isPersonInCanopy(id: string): boolean {
  return layoutOfView().positions.has(id);
}

export function renderCanopy(shouldRefit: boolean): void {
  drawOnce(() => {
    drawCanopy(layoutOfView());
    if (shouldRefit) {
      frameView();
    } else {
      applyViewTransform(false);
    }
  });
}

export function startCanopy(): void {
  elementOf('fit-button', HTMLElement).addEventListener('click', showAll);
  elementOf('limbs-button', HTMLElement).addEventListener('click', toggleEveryLimb);
  startNearbyParts();
  startGenerationBands();
  startMinimap();
}

export function toggleBud(key: string, isByKeyboard = false): void {
  const before = currentCanopy();
  const bud = before?.buds.find((other) => other.key === key);
  if (before == null || bud == null) {
    return;
  }
  chosenBuds().set(key, !bud.isOpen);
  closePanel();
  redrawAround(bud.ownerId, before);
  if (isByKeyboard) {
    worldElement()
      .querySelector<HTMLElement>(`[data-bud="${CSS.escape(key)}"]`)
      ?.focus({ preventScroll: true });
  }
}

function animateArrival(element: HTMLElement, place: LayoutPosition, origin: LayoutPosition): void {
  const { id } = element.dataset;
  const x = (origin.x - place.x) * 0.35;
  const y = (origin.y - place.y) * 0.35;
  playMotion(
    element,
    { opacity: [0, 1], transform: [`translate(${inRem(x)}, ${inRem(y)}) scale(.6)`, 'none'] },
    {
      curve: springEasing,
      delay: id == null ? 260 : 140 + seededRandom(id, 3) * 160,
      duration: 560,
    },
  );
}

function animateChange(change: CanopyChange): void {
  const { after, area, before, origin } = change;
  const world = worldElement();
  const drawing = world.querySelector<SVGElement>('.world-drawing');
  if (drawing != null) {
    playMotion(drawing, { opacity: [0.4, 1] }, moveTiming);
  }
  for (const element of world.querySelectorAll<HTMLElement>(
    '[data-id], [data-bud], [data-link-tag], [data-union]',
  )) {
    const key = placeKeyOf(element);
    const place = after.get(key);
    if (place == null) {
      continue;
    }
    const start = startOf(key, place, change);
    if (!isInArea(area, [place, start])) {
      continue;
    }
    if (before.has(key)) {
      animateMove(element, start, place);
    } else {
      animateArrival(element, place, origin);
    }
  }
}

function animateMove(element: HTMLElement, start: LayoutPosition, place: LayoutPosition): void {
  const x = start.x - place.x;
  const y = start.y - place.y;
  if (x !== 0 || y !== 0) {
    playMotion(element, { transform: [`translate(${inRem(x)}, ${inRem(y)})`, 'none'] }, moveTiming);
  }
}

function areLimbsOpen({ buds }: CanopyLayout): boolean {
  return buds.length > 0 && buds.every(({ isOpen }) => isOpen);
}

function closeEveryLimb(): void {
  const depths = ancestorDepths(viewState.rootId);
  const lastOpenDepth = openGenerationCount() - 1;
  for (const { id } of family().people) {
    const depth = depths.get(id) ?? lastOpenDepth;
    chosenBuds().set(budKey(LimbKind.PARENTS, id), depth < lastOpenDepth);
    chosenBuds().set(budKey(LimbKind.SIBLINGS, id), false);
    chosenBuds().set(budKey(LimbKind.CHILDREN, id), false);
  }
  closePanel();
  renderCanopy(false);
  focusRoot();
}

function closePanel(): void {
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
}

function drawCanopy(layout: CanopyLayout): void {
  readViewSize();
  setCurrentCanopy(layout);
  const { buds, worldHeight, worldWidth } = layout;
  const world = worldElement();
  world.style.width = inRem(worldWidth);
  world.style.height = inRem(worldHeight);
  world.classList.add('canopy');
  world.classList.remove('tree-mode');
  world.classList.toggle('lines', isLinesView());
  setScene(canopyScene(layout));
  watchScene();
  showNewcomers();
  updateHighlight();
  drawGenerationBands(layout);
  drawMinimap(layout);
  elementOf('limbs-button', HTMLButtonElement).disabled = buds.length === 0;
  elementOf('limbs-button', HTMLElement).textContent = areLimbsOpen(layout)
    ? treeCopy.closeLimbs
    : treeCopy.openLimbs;
}

function layoutKey(): string {
  const { branches, reach, view } = viewState;
  const isOpenByBud = [...chosenBuds()];
  return JSON.stringify([
    branches,
    isOpenByBud,
    openGenerationCount(),
    reach,
    treeFilterKey(),
    view,
  ]);
}

function layoutOfView(): CanopyLayout {
  const loaded = family();
  if (lastLayout?.family !== loaded || lastLayout.key !== layoutKey()) {
    const { branches, reach, rootId } = viewState;
    const layout = canopyLayout(rootId, reach, branches);
    lastLayout = { family: loaded, key: layoutKey(), layout };
  }
  return { ...lastLayout.layout };
}

function openEveryLimb(): void {
  const before = currentCanopy();
  const [middle = null] = before == null ? [] : peopleFromTheMiddle(before);
  if (before == null || middle == null) {
    return;
  }
  for (const { id } of family().people) {
    for (const kind of Object.values(LimbKind)) {
      chosenBuds().set(budKey(kind, id), true);
    }
  }
  closePanel();
  redrawAround(middle.id, before, false);
  showMinimap();
}

export function redrawInPlace(before: CanopyLayout): void {
  const after = layoutOfView();
  const anchor = peopleFromTheMiddle(before).find(({ id }) => after.positions.has(id));
  if (anchor == null) {
    renderCanopy(true);
  } else {
    redrawAround(anchor.id, before, false);
  }
}

function movingKeys(change: CanopyChange, sceneBefore: CanopyScene | null): ReadonlySet<string> {
  const scene = currentScene();
  const screen = areaOnScreen();
  if (scene == null) {
    return new Set();
  }
  const crossing = [...change.after].flatMap(([key, place]) =>
    isInArea(screen, [place, startOf(key, place, change)]) ? [key, tagKey(key)] : [],
  );
  const knownKeys =
    sceneBefore == null ? null : new Set(partsOf(sceneBefore).map(({ key }) => key));
  const added = knownKeys == null ? [] : partsOf(scene).filter(({ key }) => !knownKeys.has(key));
  return new Set([crossing, added.map(({ key }) => key)].flat());
}

function peopleFromTheMiddle({ placedPeople }: CanopyLayout): ReadonlyArray<PlacedPerson> {
  const { height, width } = treeArea();
  const { scale, x, y } = viewTransform;
  const middle = { x: (width / 2 - x) / scale, y: (height / 2 - y) / scale };
  const distanceOf = (placed: PlacedPerson): number =>
    Math.hypot(placed.x - middle.x, placed.y + placed.height / 2 - middle.y);
  return placedPeople.toSorted((one, other) => distanceOf(one) - distanceOf(other));
}

function placeKeyOf({ dataset }: HTMLElement): string {
  return dataset.id ?? dataset.bud ?? dataset.linkTag ?? dataset.union ?? '';
}

function placesOf(layout: CanopyLayout): ReadonlyMap<string, LayoutPosition> {
  const { buds, placedPeople } = layout;
  return new Map(
    [
      placedPeople.map(({ id, width, x, y }) => [id, { x: x - width / 2, y }] as const),
      buds.map(({ key, x, y }) => [key, { x, y }] as const),
      unionMarks(layout).map(({ key, x, y }) => [key, { x, y }] as const),
    ].flat(),
  );
}

function redrawAround(ownerId: string, before: CanopyLayout, shouldFrame = true): void {
  const known = drawnKeys();
  const sceneBefore = currentScene();
  const layout = layoutOfView();
  const oldPlaces = placesOf(before);
  const places = placesOf(layout);
  const oldOrigin = oldPlaces.get(ownerId);
  const origin = places.get(ownerId);
  const owner = layout.placedPeople.find((placed) => placed.id === ownerId);
  if (oldOrigin == null || origin == null || owner == null) {
    drawCanopy(layout);
    return;
  }
  const shift = { x: origin.x - oldOrigin.x, y: origin.y - oldOrigin.y };
  const change = { after: places, area: null, before: oldPlaces, origin, shift };
  drawOnce(() => {
    drawCanopy(layout);
    const { scale, x, y } = viewTransform;
    showView({ scale, x: x - shift.x * scale, y: y - shift.y * scale }, false);
    if (!isMotionReduced()) {
      keepNear(movingKeys(change, shouldFrame ? sceneBefore : null));
    }
  });
  if (!isMotionReduced()) {
    const area = shouldFrame ? null : areaOnScreen();
    growCanopy(0, known, area);
    animateChange({ ...change, area });
  }
  const added = layout.placedPeople.filter((placed) => !oldPlaces.has(placed.id));
  if (shouldFrame && added.length > 0) {
    requestAnimationFrame(() => {
      if (currentCanopy() === layout) {
        showItems(added, owner);
      }
    });
  }
}

function showAll(): void {
  if (isCanopyView()) {
    fitAll();
  } else {
    focusRoot();
  }
}

function showItems(added: ReadonlyArray<PlacedPerson>, owner: PlacedPerson): void {
  const area = treeArea();
  const column = generationColumnWidth(viewTransform.scale);
  const next = frameWithItems(
    [...added, owner],
    owner,
    { ...area, width: area.width - column },
    { ...viewTransform, x: viewTransform.x - column },
  );
  showView({ ...next, x: next.x + column }, true);
}

function startOf(
  key: string,
  place: LayoutPosition,
  { before, shift }: CanopyChange,
): LayoutPosition {
  const old = before.get(key);
  return old == null ? place : { x: old.x + shift.x, y: old.y + shift.y };
}

function toggleEveryLimb(): void {
  const layout = currentCanopy();
  if (layout != null && areLimbsOpen(layout)) {
    closeEveryLimb();
  } else {
    openEveryLimb();
  }
}

type CanopyChange = {
  after: ReadonlyMap<string, LayoutPosition>;
  area: WorldArea | null;
  before: ReadonlyMap<string, LayoutPosition>;
  origin: LayoutPosition;
  shift: LayoutPosition;
};

type RememberedLayout = { family: Family; key: string; layout: CanopyLayout };
