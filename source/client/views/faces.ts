import type { Point } from '#source/client/motion/curves';
import {
  isReadingView,
  readingPane,
  viewportElement,
  worldElement,
} from '#source/client/page/areas';
import { currentLayout, viewTransform } from '#source/client/tree/layout-store';
import { centerOf } from '#source/client/views/center';
import { drawnFan } from '#source/client/views/fan-store';
import { isFanView } from '#source/client/views/shown-view';

const EDGE_PIXELS = 20;

export function captureFaces(): Faces {
  const faces = new Map<string, Face>();
  const area = (isReadingView() ? readingPane() : viewportElement()).getBoundingClientRect();
  if (area.width === 0) {
    return faces;
  }
  for (const [id, face] of facesOnView(area)) {
    if (faces.has(id) || !isInside(face, area)) {
      continue;
    }
    faces.set(id, face);
  }
  return faces;
}

function cardFaces(): ReadonlyArray<IdentifiedFace> {
  return [...worldElement().querySelectorAll<HTMLElement>('.card[data-id]:not(.away)')].map(
    (card) => [card.dataset.id ?? '', faceOf(card.querySelector<HTMLElement>('.avatar') ?? card)],
  );
}

function faceOf(element: HTMLElement): Face {
  const bounds = element.getBoundingClientRect();
  return { diameter: bounds.width, element, ...centerOf(bounds) };
}

function facesOnView(area: DOMRect): ReadonlyArray<IdentifiedFace> {
  if (isReadingView()) {
    return monogramFaces();
  }
  return isFanView() ? sectorFaces(area) : cardFaces();
}

function isInside({ x, y }: Point, area: DOMRect): boolean {
  return (
    x > area.left - EDGE_PIXELS &&
    x < area.right + EDGE_PIXELS &&
    y > area.top - EDGE_PIXELS &&
    y < area.bottom + EDGE_PIXELS
  );
}

function monogramFaces(): ReadonlyArray<IdentifiedFace> {
  const monograms = readingPane().querySelectorAll<HTMLElement>('.monogram[data-monogram]');
  return [...monograms].map((monogram) => [monogram.dataset.monogram ?? '', faceOf(monogram)]);
}

function sectorFaces(area: DOMRect): ReadonlyArray<IdentifiedFace> {
  const { scale, x, y } = viewTransform;
  const sectors = worldElement().querySelectorAll<SVGElement>('.sector[data-id]');
  return [...sectors].flatMap((element): ReadonlyArray<IdentifiedFace> => {
    const id = element.dataset.id ?? '';
    const position = sectorOf(element) ?? currentLayout()?.positions.get(id);
    if (position == null) {
      return [];
    }
    const place = { x: area.left + x + position.x * scale, y: area.top + y + position.y * scale };
    return [[id, { diameter: 30, element, ...place }]];
  });
}

function sectorOf(element: SVGElement): Point | undefined {
  const { index, ring } = element.closest<SVGElement>('.fan-slice')?.dataset ?? {};
  return drawnFan()?.sectors.find(
    (sector) => String(sector.index) === index && String(sector.ring) === ring,
  );
}

export type Face = { diameter: number; element: HTMLElement | SVGElement; x: number; y: number };

export type Faces = ReadonlyMap<string, Face>;

type IdentifiedFace = readonly [id: string, face: Face];
