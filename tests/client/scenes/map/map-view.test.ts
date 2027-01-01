import { expect, test, vi } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import type { WholePageLook } from '#tests/client/app/fakes/whole-page';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { openPerson } from '#source/client/app/open-person';
import { viewState, ViewId } from '#source/client/app/view-state';
import { anyTrait } from '#source/client/family/person-traits';
import { mapCopy } from '#source/client/texts/map-texts';
import { switchView } from '#source/client/views/switch-view';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  pageRoot,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeCanvas, textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import { mapFamily } from '#tests/support/map-family';

const LONG_ENOUGH = 3000;
const NAME_STEP = 20;
const PIN_PATTERN = /translate\((?<x>[\d.-]+)px, (?<y>[\d.-]+)px\)/u;

function canvas(): FakeCanvas {
  const element = controlOf('map-canvas');
  expect.assert(element instanceof FakeCanvas);
  return element;
}

function openMap(search = '', look: WholePageLook = {}): ReturnType<typeof openWholePage> {
  const page = openWholePage({ family: mapFamily, search: `?view=map${search}`, ...look });
  vi.advanceTimersByTime(LONG_ENOUGH);
  return page;
}

function pinLabels(): ReadonlyArray<string> {
  const labels = controlsLike({ data: { group: anyValue } }).map(
    (pin) => pin.getAttribute('aria-label') ?? '',
  );
  return labels.toSorted();
}

function pinPlace(pin: FakeElement): Point {
  const { x, y } = PIN_PATTERN.exec(pin.style.transform ?? '')?.groups ?? {};
  return { x: Number(x), y: Number(y) };
}

function pixelsIn(length = ''): number {
  return Number(length.replace('px', ''));
}

function press(look: ElementLook): void {
  controlLike(look).fire('click');
  vi.advanceTimersByTime(LONG_ENOUGH);
}

function tapAt({ x, y }: Point): void {
  canvas().fire('pointerdown', { clientX: x, clientY: y + 500, pointerId: 1 });
  canvas().fire('pointerup', { pointerId: 1 });
}

function title(): string {
  return controlOf('map-sheet-title').textContent;
}

test('shows the places of the family, and hides the tree', () => {
  openMap();
  expect(controlOf('family-map').hidden).toBe(false);
  expect(controlOf('viewport').hidden).toBe(true);
  expect(controlOf('map-places').textContent).toBe('4 lugares');
  expect(controlOf('map-off').textContent).toBe('5 fora do mapa');
  expect(controlOf('map-empty').hidden).toBe(true);
  expect(controlOf('map-sheet').classList.contains('open')).toBe(false);
  expect(pinLabels()).toContain('Ilha, 1 pessoa');
  expect(textsOn(canvas())).toStrictEqual(expect.arrayContaining(['Farol']));
});

test('opens a place, one of its people, and goes back', () => {
  const { history } = openMap('&place=harbor');
  expect(title()).toBe('Porto');
  expect(controlOf('map-back').hidden).toBe(true);
  expect(controlOf('map-sheet-list').textContent).toContain('Ana Clara do Bosque Lago');
  press({ data: { route: 'grandfather' }, inside: 'map-sheet-list' });
  expect(title()).toBe('Gil Lago Filho');
  expect(history.address.search).toBe('?view=map&route=grandfather');
  const text = controlOf('map-sheet-list').textContent;
  expect(text).toContain('Nascimento, por volta de 1930');
  expect(text).toContain('Sepultamento, 1999');
  expect(text).toContain(mapCopy.familyTold);
  expect(text).toContain(mapCopy.probablePlace);
  expect(text).toContain(mapCopy.probablyHere);
  const doubt = controlsLike({ inside: 'map-sheet-list', tag: 'small' }).find(
    ({ textContent }) => textContent === mapCopy.probablyHere,
  );
  expect(doubt?.getAttribute('class')).toContain('map-event-place');
  press({ data: { place: 'island' }, inside: 'map-sheet-list' });
  expect(title()).toBe('Ilha');
  press({ data: { element: 'map-back' } });
  expect(title()).toBe('Gil Lago Filho');
  press({ data: { element: 'map-back' } });
  expect(title()).toBe('Porto');
  press({ data: { element: 'map-close' } });
  expect(history.address.search).toBe('?view=map');
});

test('stays on the route when the filters leave the person out of a stop', () => {
  const { history } = openMap('&era=21&route=grandfather');
  press({ data: { place: 'island' }, inside: 'map-sheet-list' });
  expect(title()).toBe('Gil Lago Filho');
  expect(history.address.search).toBe('?view=map&era=21&route=grandfather');
});

test('forgets a flight that another view interrupted', () => {
  openMap();
  const resizeTo = (width: number): void => {
    Object.assign(canvas(), { clientWidth: width });
    canvas().fire('resize');
  };
  const width = canvas().clientWidth;
  const first = pinLabels();
  controlLike({ data: { jump: '0' } }).fire('click');
  switchView(ViewId.FAN);
  resizeTo(0);
  vi.advanceTimersByTime(LONG_ENOUGH);
  switchView(ViewId.MAP);
  resizeTo(width);
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(pinLabels()).toStrictEqual(first);
});

function chooseOnly(name: string, value: string): void {
  press({ data: { element: `${name}-button` } });
  press({ inside: { data: { option: value }, inside: `${name}-list` }, part: 'only' });
}

test('opens the sheet of the person on the route', () => {
  openMap('&route=grandfather');
  press({ data: { element: 'map-see-person' } });
  expect(controlOf('person-panel').textContent).toContain('Gil Lago Filho');
});

test('filters by branch and by era, and clears both', () => {
  const { history } = openMap();
  chooseOnly('map-branches', 'bosque');
  expect(viewState.branches).toStrictEqual(['bosque']);
  chooseOnly('map-eras', '19');
  expect(history.address.search).toBe('?view=map&branches=bosque&era=19');
  expect(controlOf('map-empty').hidden).toBe(false);
  expect(pinLabels()).toStrictEqual([]);
  press({ data: { element: 'map-clear' } });
  expect(viewState).toMatchObject({ branches: ['lago', 'bosque'], traits: anyTrait });
  chooseOnly('map-branches', 'lago');
  press({ data: { option: 'lago' }, inside: 'map-branches-list' });
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(history.address.search).toBe('?view=map');
});

test('lists every place and everyone out of the map', () => {
  openMap('&era=20');
  press({ data: { element: 'map-places' } });
  expect(controlOf('map-sheet-detail').textContent).toBe('3 lugares com estes filtros');
  expect(controlsLike({ data: { place: anyValue }, inside: 'map-sheet-list' })).toHaveLength(3);
  press({ data: { element: 'map-off' } });
  expect(title()).toBe(mapCopy.offMap);
  const text = controlOf('map-sheet-list').textContent;
  expect(text).toContain(mapCopy.undatedHeading);
  expect(text).toContain('Naturalidade, sem data');
  press({ data: { route: 'aunt' }, inside: 'map-sheet-list' });
  expect(controlOf('map-sheet-list').textContent).toBe(mapCopy.unknownPlace);
  controlOf('map-area').fire('keydown', { key: 'Escape' });
  expect(viewState.mapSheet).toBeNull();
});

test('says so when the filters leave nobody', () => {
  openMap('&place=island&era=21', { family: { ...mapFamily, isGuest: true } });
  expect(controlOf('map-sheet-list').textContent).toBe(mapCopy.emptyPlace);
  press({ data: { option: '21' }, inside: 'map-eras-list' });
  press({ data: { element: 'map-off' } });
  expect(controlOf('map-sheet-list').textContent).toBe(mapCopy.emptyOffMap);
});

test('goes to a region and back to the whole map', () => {
  openMap('&places');
  const mapLabels = pinLabels();
  press({ data: { jump: '0' } });
  expect(viewState.mapSheet).toBeNull();
  expect(pinLabels()).not.toStrictEqual(mapLabels);
  press({ data: { jump: '' } });
  expect(pinLabels()).toStrictEqual(mapLabels);
  controlOf('map-jumps').fire('click');
  expect(pinLabels()).toStrictEqual(mapLabels);
});

test('opens the pin under the finger, and comes closer to a group', () => {
  openMap('&places');
  const lone = controlLike({ data: { group: 'island' } });
  tapAt(pinPlace(lone));
  expect(title()).toBe('Ilha');
  press({ data: { element: 'map-close' } });
  press({ data: { jump: '' } });
  press({ data: { element: 'map-places' } });
  const group = controlsLike({ data: { group: anyValue } }).find(
    ({ dataset }) => dataset.group !== 'island',
  );
  expect.assert(group != null);
  group.fire('click');
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(viewState.mapSheet).toBeNull();
  expect(controlsLike({ data: { group: anyValue } }).length).toBeGreaterThan(1);
});

test('comes closer with the buttons and with two taps', () => {
  openMap();
  const scaleOf = (): number => {
    const scales = canvas().calls.filter(({ name }) => name === 'scale');
    return Number(scales.at(-1)?.values.at(0));
  };
  const first = scaleOf();
  press({ data: { element: 'map-zoom-in' } });
  const closer = scaleOf();
  expect(closer).toBeGreaterThan(first);
  press({ data: { element: 'map-zoom-out' } });
  expect(scaleOf()).toBeCloseTo(first);
  tapAt({ x: 5, y: 5 });
  tapAt({ x: 5, y: 5 });
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(scaleOf()).toBeGreaterThan(first);
  canvas().fire('wheel', { clientX: 500, clientY: 800, deltaY: 100 });
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(controlsLike({ data: { group: anyValue } }).length).toBeGreaterThan(0);
});

test('opens a place by a tap on its name', () => {
  openMap('&era=21');
  const [pin] = controlsLike({ data: { group: anyValue } });
  expect.assert(pin != null);
  const name = controlLike({ inside: { data: { group: anyValue } }, part: 'map-pin-name' });
  const { x, y } = pinPlace(pin);
  tapAt({ x: x + pixelsIn(name.style.left) + NAME_STEP, y: y + pixelsIn(name.style.top) + 2 });
  expect(controlOf('map-sheet').classList.contains('open')).toBe(true);
});

test('does not repeat the name of a place that is its own region', () => {
  openMap('&route=child');
  const { textContent } = controlOf('map-sheet-list');
  expect(textContent.split('Porto')).toHaveLength(2);
});

test('numbers the stops of a route', () => {
  openMap('&route=grandfather', { isPhone: true });
  const numbers = controlsLike({ part: 'map-pin-count' }).map(({ textContent }) => textContent);
  expect(numbers.join(' ')).toMatch(/1/u);
  expect(numbers.join('·').split('·').toSorted()).toStrictEqual(['1', '2', '3', '4']);
});

test('draws a route at once when motion is reduced', () => {
  openMap('', { isMotionReduced: true });
  openPerson('grandfather');
  vi.advanceTimersByTime(20);
  expect(title()).toBe('Gil Lago Filho');
  expect(canvas().calls.some(({ name }) => name === 'setLineDash')).toBe(true);
});

test('follows a person from another view, also outside the chosen branches', () => {
  openMap('&branches=bosque');
  openPerson('father');
  expect(viewState).toMatchObject({ branches: ['lago', 'bosque'], selectedId: null });
  switchView(ViewId.FAMILY);
  expect(viewState).toMatchObject({ focusedId: 'father', mapSheet: null });
  switchView(ViewId.MAP);
  expect(title()).toBe('Beto Lago');
});

test('opens the address of a person with the sheet over the map', () => {
  openMap('&person=father');
  expect(title()).toBe('Beto Lago');
  expect(controlOf('person-panel').textContent).toContain('Beto Lago');
  openPerson('grandfather');
  expect(viewState.selectedId).toBeNull();
});

test('draws again when the screen or the colors change', () => {
  openMap();
  const callCount = canvas().calls.length;
  Object.assign(canvas(), { clientWidth: 500 });
  canvas().fire('resize');
  vi.advanceTimersByTime(LONG_ENOUGH);
  const resizedCount = canvas().calls.length;
  expect(resizedCount).toBeGreaterThan(callCount);
  pageRoot().fire('mutation');
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(canvas().calls.length).toBeGreaterThan(resizedCount);
  Object.assign(canvas(), { clientWidth: 0 });
  canvas().fire('resize');
  switchView(ViewId.FAN);
  pageRoot().fire('mutation');
  expect(controlOf('family-map').hidden).toBe(true);
});

test('opens the journey over the map', () => {
  openMap('', { isMotionReduced: true });
  press({ data: { element: 'map-journey' } });
  expect(controlOf('journey').hidden).toBe(false);
  controlOf('journey-close').click();
  vi.advanceTimersByTime(LONG_ENOUGH);
  expect(controlOf('journey').hidden).toBe(true);
  expect(viewState.view).toBe(ViewId.MAP);
});
