import type { BoundFunctions, queries } from '@testing-library/react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, onTestFinished, vi } from 'vitest';
import type { MapSheet } from '#source/client/app/view-state';
import type { Family } from '#source/client/family/family-types';
import type { TraitFilter } from '#source/client/family/person-traits';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { ViewId, viewState } from '#source/client/app/view-state';
import { allBranchIds } from '#source/client/family/branches';
import { setFamily } from '#source/client/family/family-store';
import { firmestFirst } from '#source/client/family/path-level';
import { anyTrait } from '#source/client/family/person-traits';
import { elementOf } from '#source/client/page/dom';
import { startMap } from '#source/client/scenes/map/map-view';
import { recordingContext } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeResizeObserver } from '#tests/client/scenes/fakes/fake-resize-observer';
import { MotionPreference, preferMotion } from '#tests/client/support/motion-preference';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { mapFamily } from '#tests/support/map-family';

const PIN_PATTERN = /translate\((?<left>[\d.-]+)px, (?<top>[\d.-]+)px\)/u;
const ROOT_ID = 'child';
const screenSize = { height: 600, width: 1000 };
export const mapActions = {
  isFanFamilyChosen: (): boolean => false,
  openJourney: vi.fn<() => void>(),
  redrawWithMotion: vi.fn<(change: () => void) => void>(),
  selectPerson: vi.fn<(id: string) => void>(),
};

export async function click(element: Element): Promise<void> {
  await settled(() => {
    fireEvent.click(element);
  });
}

export function filters(): ReadonlyArray<HTMLElement> {
  return within(elementOf('map-filters', HTMLElement)).queryAllByRole('combobox');
}

export async function openMap(look: MapLook = {}): Promise<void> {
  vi.clearAllMocks();
  showScreenPage({ isSmallScreen: look.isSmallScreen ?? false });
  preferMotion(MotionPreference.REDUCED);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  Object.assign(HTMLCanvasElement.prototype, { getContext: () => recordingContext([]) });
  resizeScreen(screenSize.width);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(screenSize.height);
  setFamily(look.family ?? mapFamily);
  Object.assign(viewState, {
    branches: allBranchIds(),
    confirmations: firmestFirst,
    mapSheet: look.sheet ?? null,
    rootId: ROOT_ID,
    traits: { ...anyTrait, ...look.traits },
    view: ViewId.MAP,
  });
  registerPageActions(mapActions);
  const places = ['map-area', 'map-filters'].map((name) => elementOf(name, HTMLElement));
  onTestFinished(() =>
    settled(() => {
      for (const place of places) {
        leaveRoot(place);
      }
    }),
  );
  await settled(startMap);
  await refreshMap();
}

export function pinLabels(): ReadonlyArray<string> {
  return pins()
    .map((pin) => pin.getAttribute('aria-label') ?? '')
    .toSorted();
}

export function pinPlace(pin: HTMLElement): PagePlace {
  const { left, top } = PIN_PATTERN.exec(pin.style.transform)?.groups ?? {};
  return { left: Number(left), top: Number(top) };
}

export function pins(): ReadonlyArray<HTMLElement> {
  return screen.queryAllByRole('button', { name: /, \d+ pessoas?$/u });
}

export async function press(name: RegExp | string): Promise<void> {
  const map = elementOf('family-map', HTMLElement);
  await click(within(map).getByRole('button', { name }));
}

export async function pressInSheet(name: RegExp | string): Promise<void> {
  await click(sheet().getByRole('button', { name }));
}

export async function sheetGone(): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

export async function refreshMap(): Promise<void> {
  await settled(() => pageAction('renderMap')());
}

export function resizeScreen(width: number): void {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
}

export function sheet(): SheetQueries {
  return within(screen.getByRole('dialog'));
}

export async function tapAt({ left, top }: PagePlace): Promise<void> {
  const surface = screen.getByTestId('map-surface');
  await settled(() => {
    fireEvent.pointerDown(surface, { clientX: left, clientY: top, pointerId: 1 });
    fireEvent.pointerUp(surface, { pointerId: 1 });
  });
}

export function title(): string | null {
  return sheet().getByRole('heading', { level: 2 }).textContent;
}

type MapLook = {
  family?: Family;
  isSmallScreen?: boolean;
  sheet?: MapSheet;
  traits?: Partial<TraitFilter>;
};

type PagePlace = { left: number; top: number };

type SheetQueries = BoundFunctions<typeof queries>;
