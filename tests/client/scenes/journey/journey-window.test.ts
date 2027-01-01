import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { buildJourney } from '#source/client/scenes/journey/journey-scene';
import { startJourney } from '#source/client/scenes/journey/journey-window';
import { journeyTexts } from '#source/client/texts/journey-texts';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { textsOn } from '#tests/client/scenes/fakes/fake-canvas';
import {
  firePage,
  pageCanvas,
  pageElement,
  pageElementLike,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const openPerson = vi.fn<(id: string) => void>();
const openSuggestion = vi.fn<(id: string | null) => void>();
const mapReferences = [
  { name: 'Farol', position: [-9, -37], scale: 1 },
  { name: 'Longe', position: [70, 100], scale: 1 },
] as const;

function lastScale(): number {
  const { calls } = pageCanvas('journey');
  const { values: [scale] = [] } = calls.findLast(({ name }) => name === 'scale') ?? {};
  return Number(scale);
}

function openPage(rootId: string, options: FakePageLook = {}): void {
  showFakePage(options);
  registerPageActions({ openPerson, openSuggestion });
  viewState.rootId = rootId;
  startJourney();
  pageAction('openJourney')();
}

function placeButton(placeId: string): FakeElement | undefined {
  return pageElement('journey-places').children.find(({ dataset }) => dataset.place === placeId);
}

beforeEach(() => {
  setFamily({ ...sceneFamily, mapReferences });
  setViewer(null);
});

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
  vi.clearAllMocks();
});

test('travels to the end and starts again', async () => {
  openPage('child');
  const scene = buildJourney('child');
  await passTime(3000);
  expect(pageElement('journey-title').textContent).toBe('Vale');
  expect(pageElement('journey-skip').textContent).toBe(journeyTexts.skip);
  await passTime(30_000);
  expect(pageElement('journey-title').textContent).toBe(scene.ending.title);
  expect(pageElement('journey-skip').textContent).toBe(journeyTexts.watchAgain);
  const texts = textsOn(pageCanvas('journey'));
  expect(texts).toStrictEqual(expect.arrayContaining(['Ilha', 'Gil', 'Beto', 'Clara', 'Farol']));
  expect(texts).not.toContain('Longe');
  pageElement('journey-skip').fire('click');
  await passTime(3000);
  expect(pageElement('journey-title').textContent).toBe('Vale');
});

test('starts again after the visitor leaves the page at the end', async () => {
  openPage('child');
  pageElement('journey-skip').fire('click');
  await passTime(3000);
  firePage('visibilitychange');
  expect(pageElement('journey-title').textContent).toBe('');
  expect(pageElement('journey-skip').textContent).toBe(journeyTexts.skip);
  await passTime(3000);
  expect(pageElement('journey-title').textContent).toBe('Vale');
});

test('keeps the chosen place and the middle of the journey when the visitor leaves', async () => {
  openPage('child');
  await passTime(3000);
  firePage('visibilitychange');
  expect(pageElement('journey-title').textContent).toBe('Vale');
  pageElement('journey-skip').fire('click');
  await passTime(3000);
  placeButton('valley')?.fire('click');
  await passTime(2000);
  firePage('visibilitychange');
  await passTime(1000);
  expect(pageElement('journey-title').textContent).toBe('Vale, Praia');
});

test('tells the journey again in still pictures with less motion', async () => {
  openPage('child', { isMotionReduced: true });
  const { ending, stops } = buildJourney('child');
  expect(pageElement('journey-title').textContent).toBe(ending.title);
  pageElement('journey-skip').fire('click');
  for (const { endTime, startTime, title } of stops) {
    expect(pageElement('journey-title').textContent).toBe(title);
    expect(pageElement('journey-skip').textContent).toBe(journeyTexts.skip);
    await passTime((endTime - startTime) * 1000 + 1);
  }
  expect(pageElement('journey-title').textContent).toBe(ending.title);
  expect(pageElement('journey-skip').textContent).toBe(journeyTexts.watchAgain);
});

test('skips the still pictures', async () => {
  openPage('child', { isMotionReduced: true });
  const { ending } = buildJourney('child');
  pageElement('journey-skip').fire('click');
  pageElement('journey-skip').fire('click');
  expect(pageElement('journey-title').textContent).toBe(ending.title);
  await passTime(60_000);
  expect(pageElement('journey-title').textContent).toBe(ending.title);
});

test('skips to the end', async () => {
  openPage('child');
  pageElement('journey-skip').fire('click');
  await passTime(1000);
  expect(pageElement('journey').classList.contains('arrived')).toBe(true);
});

test('chooses a place, leaves it, and opens one of its people', async () => {
  openPage('child');
  pageElement('journey-skip').fire('click');
  await passTime(3000);
  placeButton('valley')?.fire('click');
  await passTime(2000);
  expect(placeButton('valley')?.getAttribute('aria-pressed')).toBe('true');
  expect(pageElement('journey-title').textContent).toBe('Vale, Praia');
  placeButton('valley')?.fire('click');
  await passTime(2000);
  expect(placeButton('valley')?.getAttribute('aria-pressed')).toBe('false');
  placeButton('island')?.fire('click');
  pageElementLike({ data: { person: anyValue }, inside: 'journey-sentence' }).fire('click');
  await passTime(1000);
  expect(openPerson).toHaveBeenCalledWith('grandfather');
  expect(pageElement('journey').hidden).toBe(true);
});

test('chooses the place under the finger', () => {
  openPage('grandmother', { isMotionReduced: true });
  const canvas = pageCanvas('journey');
  canvas.fire('pointerdown', { clientX: 5, clientY: 5, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
  expect(placeButton('valley')?.getAttribute('aria-pressed')).toBe('false');
  const pin = canvas.calls.findLast(({ text }) => text === 'Vale');
  expect.assert(pin != null);
  const [, clientX, clientY] = pin.values;
  canvas.fire('pointerdown', { clientX, clientY, pointerId: 1 });
  canvas.fire('pointerup', { pointerId: 1 });
  expect(placeButton('valley')?.getAttribute('aria-pressed')).toBe('true');
});

test('moves the map with the finger only after the end', async () => {
  openPage('child');
  await passTime(100);
  const canvas = pageCanvas('journey');
  canvas.fire('wheel', { clientX: 500, clientY: 300, deltaY: -100 });
  await passTime(3000);
  expect(pageElement('journey-title').textContent).toBe('Vale');
  pageElement('journey-skip').fire('click');
  await passTime(3000);
  const scaleBefore = lastScale();
  canvas.calls.length = 0;
  canvas.fire('wheel', { clientX: 500, clientY: 300, deltaY: -100 });
  await passTime(100);
  const [first, ...others] = canvas.calls.filter(({ name }) => name === 'scale');
  expect(lastScale()).toBeGreaterThan(scaleBefore);
  expect(others.at(-1)?.values).toStrictEqual(first?.values);
});

test('adds up the moves of the map made before the next frame', async () => {
  openPage('child');
  pageElement('journey-skip').fire('click');
  await passTime(5000);
  const canvas = pageCanvas('journey');
  const scaleAfter = async (steps: ReadonlyArray<number>): Promise<number> => {
    for (const deltaY of steps) {
      canvas.fire('wheel', { clientX: 500, clientY: 300, deltaY });
    }
    await passTime(100);
    return lastScale();
  };
  const once = await scaleAfter([-100]);
  await scaleAfter([100]);
  await expect(scaleAfter([-50, -50])).resolves.toBeCloseTo(once);
});

test('draws the still map again after a change of size', () => {
  openPage('child', { isMotionReduced: true });
  const canvas = pageCanvas('journey');
  canvas.clientWidth = 500;
  canvas.calls.length = 0;
  canvas.fire('resize');
  expect(canvas.width).toBe(1000);
  expect(textsOn(canvas)).toContain(journeyTexts.ocean);
  pressKey('Escape');
  canvas.calls.length = 0;
  canvas.fire('resize');
  expect(canvas.calls).toStrictEqual([]);
});

test('asks for the missing place', async () => {
  openPage('half', { isMotionReduced: true });
  pageElementLike({ data: { tell: anyValue }, inside: 'journey-places' }).fire('click');
  await passTime(100);
  expect(openSuggestion).toHaveBeenCalledWith('half');
});

test('stays open when the click hits nothing', () => {
  openPage('child', { isMotionReduced: true });
  pageElement('journey-text').fire('click');
  pageElement('journey').fire('click');
  expect(pageElement('journey').hidden).toBe(false);
  pageElement('journey-close').fire('click');
  expect(pageElement('journey').hidden).toBe(true);
  pageElement('journey-close').fire('click');
  pageElement('journey-skip').fire('click');
  expect(pageElement('journey').hidden).toBe(true);
});

test('shows the encounter without a known place', async () => {
  setFamily({ ...sceneFamily, meetings: [] });
  openPage('child');
  await passTime(12_000);
  expect(textsOn(pageCanvas('journey'))).toStrictEqual(expect.arrayContaining(['Beto', 'Clara']));
});

test('lights the state of a person', async () => {
  const family = familyWithPerson('grandfather', { origin: { placeId: 'shore' } });
  setFamily({ ...family, mapReferences: [] });
  openPage('child');
  await passTime(3000);
  expect(pageCanvas('journey').calls.map(({ name }) => name)).toContain('setLineDash');
});

test('shows an empty map when no place is known', async () => {
  openPage('mother');
  await passTime(1000);
  expect(pageElement('journey-title').textContent).toBe(buildJourney('mother').ending.title);
  expect(textsOn(pageCanvas('journey'))).toContain(journeyTexts.ocean);
  pageElement('journey-skip').fire('click');
  await passTime(1000);
  expect(pageElement('journey').classList.contains('arrived')).toBe(true);
});
