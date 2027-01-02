import type { Mock } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';
import type { Visitor } from '#source/client/access/access-client';
import type { Family } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { ControlsPageLook } from '#tests/client/controls/fakes/controls-page';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { StorageKey } from '#source/client/app/browser-storage';
import { loadParts } from '#source/client/app/lazy-parts';
import { startPage } from '#source/client/app/page';
import { pageParts } from '#source/client/app/page-parts';
import { pageHtml } from '#source/client/page/page-html';
import { forgetTree } from '#source/client/scenes/tree-3d/open-tree';
import { forgetBuds } from '#source/client/tree/canopy-store';
import { FakeHistory, showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlOf,
  controlsLike,
  markedControls,
  pointAt,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { sceneFamily } from '#tests/support/scene-family';

const AREA_HEIGHT_IN_PIXELS = 600;
const AREA_WIDTH_IN_PIXELS = 1000;
const FRAME_IN_MILLISECONDS = 16;
const FIRST_FRAMES_IN_MILLISECONDS = 100;
const TAP_IN_PIXELS = 10;
const BODY_PATTERN = /<body>(?<body>.*)<\/body>/su;
const clientFolder = new URL('../../../../source/client/', import.meta.url);
const firstPlace = placeAt(TAP_IN_PIXELS, TAP_IN_PIXELS);
const areaIds = ['reading-pane', 'viewport'];
vi.stubGlobal('document', { documentElement: { dataset: {} } });
vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ documents: [] })));
await loadParts(pageParts);

export function openWholePage({
  family = sceneFamily,
  hostname = 'localhost',
  linkedPersonId = null,
  search = '',
  stored = { [StorageKey.OPENING]: 'seen' },
  visitor = null,
  ...look
}: WholePageLook = {}): WholePage {
  settlePage();
  FakeAppearanceObserver.forget();
  Object.assign(FakeCanvas, {
    failingKind: null,
    graphics: { calls: [], failingCheck: null },
    picture: new Blob(['picture']),
  });
  showControlsPage({ ...look, markup: wholeMarkup(family), stored });
  const history = showAddress(search, hostname);
  const copyText = vi.fn<CopyText>(() => Promise.resolve());
  const request = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ readIds: ['known-child', 'paper-book'] })),
  );
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('fetch', request);
  for (const id of areaIds) {
    controlOf(id).bounds = {
      bottom: AREA_HEIGHT_IN_PIXELS,
      height: AREA_HEIGHT_IN_PIXELS,
      left: 0,
      right: AREA_WIDTH_IN_PIXELS,
      top: 0,
      width: AREA_WIDTH_IN_PIXELS,
    };
  }
  forgetBuds();
  forgetTree();
  startPage({ linkedPersonId, updates: family.updates ?? [], visitor });
  vi.advanceTimersByTime(FIRST_FRAMES_IN_MILLISECONDS);
  return { copyText, history, request };
}

export function markedPersonIds(mark: string, look: ElementLook): ReadonlyArray<string> {
  return markedControls(mark, look).flatMap(({ dataset }) => dataset.id ?? []);
}

export function personIdsIn(look: ElementLook): ReadonlyArray<string> {
  return controlsLike(look).flatMap(({ dataset }) => dataset.id ?? []);
}

export function tap(element: FakeElement, place: Point = firstPlace): void {
  const finger = { button: 0, clientX: place.x, clientY: place.y, isPrimary: true, pointerId: 1 };
  pointAt(element);
  for (const type of ['pointerdown', 'pointerup', 'click']) {
    element.fire(type, { ...finger, pointerType: 'mouse', type });
  }
}

function settlePage(): void {
  if (Reflect.get(globalThis, 'history') instanceof FakeHistory) {
    vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  }
}

function wholeMarkup(family: Family): string {
  const folder = new URL('markup/', clientFolder);
  const markupEntries = readdirSync(fileURLToPath(folder)).map(
    (file): readonly [string, string] => [
      basename(file, '.html'),
      readFileSync(new URL(file, folder), 'utf8'),
    ],
  );
  const template = readFileSync(new URL('index.html', clientFolder), 'utf8');
  const html = pageHtml(template, new Map(markupEntries), family);
  return BODY_PATTERN.exec(html)?.groups?.body ?? '';
}

type CopyText = (text: string) => Promise<void>;

type PageVisit = {
  family?: Family;
  hostname?: string;
  linkedPersonId?: string | null;
  search?: string;
  visitor?: Promise<Visitor> | null;
};

export type WholePage = {
  copyText: Mock<CopyText>;
  history: FakeHistory;
  request: Mock<typeof fetch>;
};

export type WholePageLook = ControlsPageLook & PageVisit;
