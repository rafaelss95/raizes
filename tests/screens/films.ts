import type { Page } from '@playwright/test';
import type { Step } from '#tests/screens/scene-steps';
import type { ScreenVisit } from '#tests/screens/screen-visit';
import { StorageKey } from '#source/client/app/browser-storage';
import { absenceTexts } from '#source/client/texts/absence-texts';
import { lineageTexts } from '#source/client/texts/lineage-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { tourTexts } from '#source/client/texts/tour-texts';
import { holding, pressing, typing } from '#tests/screens/scene-steps';

const DRAG_DOWN_IN_PIXELS = 120;
const DRAG_LEFT_IN_PIXELS = -90;
const HALF = 0.5;
const GROWTH_IN_MILLISECONDS = 1600;
const ROLL_IN_PIXELS = 600;
const TURN_DOWN_IN_PIXELS = 20;
const ZOOM_IN_PIXELS = -240;
const centerShift = { across: 20, down: 30 } as const;
const drawn = { frameCount: 8, pace: 400 } as const;
const quick = { frameCount: 6, pace: 64 } as const;
const slow = { frameCount: 8, pace: 800 } as const;
const steady = { frameCount: 6, pace: 200 } as const;
export const films = [
  { ...quick, address: '?', name: 'window-opens', steps: [typing('Control+k')] },
  { ...quick, address: '?stories', name: 'window-closes', steps: [pressing('Fechar')] },
  { ...quick, address: '?', name: 'menu-opens', steps: [pressing('Menu')] },
  { ...quick, address: '?', name: 'filters-open', steps: [pressing(/^Filtros/u)] },
  { ...quick, address: '?', name: 'notifications-open', steps: [pressing(/^Notificações/u)] },
  { ...quick, address: '?', name: 'legend-opens', steps: [pressing('Legenda')] },
  { ...quick, address: '?', name: 'card-menu-opens', steps: [holding(/^Davi Lago, Pai/u)] },
  { ...steady, address: '?', name: 'person-opens', steps: [pressing(/^Davi Lago, Pai/u)] },
  { ...steady, address: '?person=line4', name: 'person-closes', steps: [pressing('Fechar')] },
  { ...steady, address: '?', name: 'siblings-open', steps: [pressing(/^Abrir 2 irmãos de Davi/u)] },
  { ...steady, address: '?', name: 'children-close', steps: [pressing(/^Fechar 2 filhos/u)] },
  { ...steady, address: '?', name: 'to-family', steps: [pressing('Família')] },
  { ...steady, address: '?', name: 'to-generations', steps: [pressing('Gerações')] },
  { ...steady, address: '?', name: 'to-fan', steps: [pressing('Leque')] },
  { ...steady, address: '?', name: 'to-lines', steps: [pressing('Linhas')] },
  { ...steady, address: '?', name: 'to-map', steps: [pressing('Mapa')] },
  { ...drawn, address: '?', name: 'to-3d', steps: [pressing('3D')] },
  { ...steady, address: '?view=3d', name: 'to-canopy', steps: [pressing('Copa')] },
  { ...steady, address: '?view=family', name: 'family-walks', steps: [pressing(/^Davi Pai/u)] },
  {
    ...steady,
    address: '?',
    name: 'tree-dragged',
    steps: [dragging(DRAG_LEFT_IN_PIXELS, DRAG_DOWN_IN_PIXELS)],
  },
  {
    ...steady,
    address: '?view=map',
    name: 'map-dragged',
    steps: [dragging(DRAG_LEFT_IN_PIXELS, DRAG_DOWN_IN_PIXELS)],
  },
  {
    ...drawn,
    address: '?view=3d',
    movesFromStart: true,
    name: 'turned-3d',
    steps: [waiting(GROWTH_IN_MILLISECONDS), dragging(DRAG_LEFT_IN_PIXELS, TURN_DOWN_IN_PIXELS)],
  },
  { ...steady, address: '?', name: 'tree-closer', steps: [rolling(ZOOM_IN_PIXELS)] },
  { ...steady, address: '?', name: 'tree-framed', steps: [pressing(pageShellTexts.frameTree)] },
  { ...steady, address: '?timeline', name: 'timeline-rolls', steps: [rolling(ROLL_IN_PIXELS)] },
  { ...steady, address: '?tour', name: 'tour-moves', steps: [pressing(tourTexts.next)] },
  {
    ...steady,
    address: '?compare=doc-01,doc-02',
    name: 'compare-closer',
    steps: [pressing('Aproximar')],
  },
  {
    ...slow,
    address: '?document=doc-01',
    hasTrueAges: true,
    name: 'document-read',
    steps: [],
    tolerance: 0.02,
  },
  {
    ...slow,
    address: '?',
    frameCount: 10,
    hasTrueAges: true,
    name: 'opening',
    pace: 1600,
    steps: [],
    storedKeys: [StorageKey.HINT, StorageKey.TOUR],
  },
  {
    ...quick,
    address: '?',
    hasTrueAges: true,
    name: 'opening-appears',
    steps: [],
    storedKeys: [StorageKey.HINT, StorageKey.TOUR],
  },
  {
    ...slow,
    address: '?absence=line16',
    hasTrueAges: true,
    name: 'absence-spreads',
    steps: [pressing(absenceTexts.see)],
  },
  {
    ...slow,
    address: '?lineage',
    hasTrueAges: true,
    name: 'lineage-writes',
    steps: [pressing(lineageTexts.begin)],
  },
  { ...slow, address: '?view=map', name: 'journey', steps: [pressing(pageCopy.mapJourney)] },
  {
    ...slow,
    address: '?',
    name: 'hint',
    steps: [],
    storedKeys: [StorageKey.OPENING, StorageKey.TOUR],
  },
] as const satisfies ReadonlyArray<Film>;

function dragging(across: number, down: number): Step {
  return async (page) => {
    const { left, top } = screenCenter(page);
    await page.mouse.move(left, top);
    await page.mouse.down();
    await page.mouse.move(left + across * HALF, top + down * HALF);
    await page.mouse.move(left + across, top + down);
    await page.mouse.up();
  };
}

function rolling(distance: number): Step {
  return async (page) => {
    const { left, top } = screenCenter(page);
    await page.mouse.move(left, top);
    await page.mouse.wheel(0, distance);
  };
}

function waiting(time: number): Step {
  return (page) => page.clock.runFor(time);
}

function screenCenter(page: Page): ScreenPoint {
  const { height = 0, width = 0 } = page.viewportSize() ?? {};
  return { left: width * HALF + centerShift.across, top: height * HALF + centerShift.down };
}

export type Film = FilmDescription & ScreenVisit;

type FilmDescription = {
  address: string;
  frameCount: number;
  hasTrueAges?: boolean;
  movesFromStart?: boolean;
  name: string;
  pace: number;
  steps: ReadonlyArray<Step>;
  tolerance?: number;
};

type ScreenPoint = { left: number; top: number };
