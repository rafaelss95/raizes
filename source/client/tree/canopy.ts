import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { LayoutPosition } from '#source/client/tree/layout-types';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { treeArea } from '#source/client/controls/drawer-space';
import { ancestorDepths } from '#source/client/family/relatives';
import { SMOOTH_EASING, SPRING_EASING } from '#source/client/motion/easing';
import { isCanopyView, worldElement } from '#source/client/page/areas';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { budHtml, cardHtml, vacancyHtml } from '#source/client/tree/canopy-cards';
import { canopyDrawingHtml } from '#source/client/tree/canopy-drawing';
import { frameWithItems } from '#source/client/tree/canopy-framing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { isLinesView } from '#source/client/tree/canopy-measures';
import {
  budKey,
  chosenBuds,
  currentCanopy,
  setCurrentCanopy,
} from '#source/client/tree/canopy-store';
import { LimbKind } from '#source/client/tree/canopy-types';
import { drawnKeys, growCanopy } from '#source/client/tree/grow-canopy';
import { updateHighlight } from '#source/client/tree/highlight';
import { viewTransform } from '#source/client/tree/layout-store';
import { seededRandom } from '#source/client/tree/leaf-spray';
import { linesDrawingHtml } from '#source/client/tree/lines-drawing';
import { linkTagsHtml } from '#source/client/tree/link-tags';
import {
  applyViewTransform,
  fitAll,
  focusRoot,
  frameView,
  showView,
} from '#source/client/tree/viewport';

const MOST_LIMBS_TO_PERSON = 14;
const moveTiming = { duration: 460, easing: SMOOTH_EASING };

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
  drawCanopy();
  if (shouldRefit) {
    frameView();
  } else {
    applyViewTransform(false);
  }
}

export function startCanopy(): void {
  elementOf('fit-button', HTMLElement).addEventListener('click', showAll);
}

export function toggleBud(key: string, isByKeyboard = false): void {
  const before = currentCanopy();
  const bud = before?.buds.find((other) => other.key === key);
  if (before == null || bud == null) {
    return;
  }
  chosenBuds().set(key, !bud.isOpen);
  if (viewState.selectedId != null) {
    viewState.selectedId = null;
    pageAction('renderPanel')();
  }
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
  element.animate(
    [
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.6)` },
      { opacity: 1, transform: 'none' },
    ],
    {
      delay: id == null ? 260 : 140 + seededRandom(id, 3) * 160,
      duration: 560,
      easing: SPRING_EASING,
      fill: 'backwards',
    },
  );
}

function animateChange(
  before: ReadonlyMap<string, LayoutPosition>,
  after: ReadonlyMap<string, LayoutPosition>,
  origin: LayoutPosition,
  shift: LayoutPosition,
): void {
  const world = worldElement();
  world.querySelector('svg')?.animate([{ opacity: 0.4 }, { opacity: 1 }], moveTiming);
  for (const element of world.querySelectorAll<HTMLElement>(
    '[data-id], [data-bud], [data-link-tag]',
  )) {
    const { bud, id, linkTag } = element.dataset;
    const key = id ?? bud ?? linkTag ?? '';
    const place = after.get(key);
    const old = before.get(key);
    if (place == null) {
      continue;
    } else if (old == null) {
      animateArrival(element, place, origin);
      continue;
    }
    const x = old.x + shift.x - place.x;
    const y = old.y + shift.y - place.y;
    if (x !== 0 || y !== 0) {
      element.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        moveTiming,
      );
    }
  }
}

function drawCanopy(): CanopyLayout {
  const layout = layoutOfView();
  setCurrentCanopy(layout);
  const { buds, placedPeople, positions, vacancies, worldHeight, worldWidth } = layout;
  const world = worldElement();
  world.style.width = `${worldWidth}px`;
  world.style.height = `${worldHeight}px`;
  world.classList.add('canopy');
  world.classList.remove('tree-mode');
  world.classList.toggle('lines', isLinesView());
  const drawing = isLinesView() ? linesDrawingHtml(layout) : canopyDrawingHtml(layout);
  world.innerHTML = [
    `<svg width="${worldWidth}" height="${worldHeight}" aria-hidden="true">${drawing}</svg>`,
    placedPeople.map((placed) => cardHtml(placed)),
    vacancies.map((vacancy) => vacancyHtml(vacancy)),
    linkTagsHtml(layout),
    buds.map((bud) => budHtml(bud, positions)),
  ]
    .flat()
    .join('');
  updateHighlight();
  return layout;
}

function layoutOfView(): CanopyLayout {
  return canopyLayout(viewState.rootId, viewState.reach, viewState.branches);
}

function placesOf({ buds, placedPeople }: CanopyLayout): ReadonlyMap<string, LayoutPosition> {
  return new Map(
    [
      placedPeople.map(({ id, width, x, y }) => [id, { x: x - width / 2, y }] as const),
      buds.map(({ key, x, y }) => [key, { x, y }] as const),
    ].flat(),
  );
}

function redrawAround(ownerId: string, before: CanopyLayout): void {
  const known = drawnKeys();
  const layout = drawCanopy();
  const oldPlaces = placesOf(before);
  const places = placesOf(layout);
  const oldOrigin = oldPlaces.get(ownerId);
  const origin = places.get(ownerId);
  const owner = layout.placedPeople.find((placed) => placed.id === ownerId);
  if (oldOrigin == null || origin == null || owner == null) {
    return;
  }
  const shift = { x: origin.x - oldOrigin.x, y: origin.y - oldOrigin.y };
  const { scale, x, y } = viewTransform;
  showView({ scale, x: x - shift.x * scale, y: y - shift.y * scale }, false);
  if (!isMotionReduced()) {
    growCanopy(0, known);
    animateChange(oldPlaces, places, origin, shift);
  }
  const added = layout.placedPeople.filter((placed) => !oldPlaces.has(placed.id));
  if (added.length > 0) {
    requestAnimationFrame(() => {
      if (currentCanopy() === layout) {
        showItems(added, owner);
      }
    });
  }
}

function showAll(): void {
  if (isCanopyView()) {
    for (const id of ancestorDepths(viewState.rootId).keys()) {
      chosenBuds().set(budKey(LimbKind.PARENTS, id), true);
    }
    renderCanopy(false);
    fitAll();
  } else {
    focusRoot();
  }
}

function showItems(added: ReadonlyArray<PlacedPerson>, owner: PlacedPerson): void {
  showView(frameWithItems([...added, owner], owner, treeArea(), viewTransform), true);
}
