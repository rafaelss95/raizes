import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, onTestFinished, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { buildJourney } from '#source/client/scenes/journey/journey-scene';
import { journeyTexts } from '#source/client/texts/journey-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  canvas,
  choosePlace,
  click,
  holdTimers,
  journeyActions,
  journeyGone,
  journeyWindow,
  openJourney,
  passTimers,
  placeButton,
  resizeJourney,
  skip,
  skipButton,
  stage,
  title,
} from '#tests/client/features/journey/journey-page';
import { passSeconds } from '#tests/client/support/drawn-frames';
import { MotionPreference } from '#tests/client/support/motion-preference';
import { pageButton } from '#tests/client/support/page-button';
import { drawing, drawnTexts, forgetDrawing } from '#tests/client/support/page-drawing';
import { settled } from '#tests/client/windows/screen-page';
import { familyWithPerson, sceneFamily, sceneReferences } from '#tests/support/scene-family';

vi.mock(import('motion/react'), async (importOriginal) => {
  const { useDrawnFrame } = await import('#tests/client/support/drawn-frames');
  return { ...(await importOriginal()), useAnimationFrame: useDrawnFrame };
});

const BIRTHDAY = '2027-05-10T12:00';
const CORNER_IN_PIXELS = 5;
const NARROW_WIDTH_IN_PIXELS = 500;
const seconds = {
  arrival: 3,
  encounter: 12,
  flight: 2,
  instant: 0.1,
  longWait: 60,
  moment: 1,
  rest: 5,
  wholeJourney: 30,
} as const;
const wheel = { back: 100, half: -50, once: -100 } as const;
const zoomIn = { clientX: 500, clientY: 300, deltaY: wheel.once };

function lastScale(): number {
  const { values: [scale] = [] } = drawing().findLast(({ name }) => name === 'scale') ?? {};
  return Number(scale);
}

function leavePage(): void {
  fireEvent(document, new Event('visibilitychange'));
}

function tapAt(clientX: number, clientY: number): void {
  fireEvent.pointerDown(canvas(), { clientX, clientY, pointerId: 1 });
  fireEvent.pointerUp(canvas(), { pointerId: 1 });
}

beforeEach(() => {
  setFamily({ ...sceneFamily, mapReferences: sceneReferences });
  setViewer(null);
});

test('travels to the end and starts again', async () => {
  await openJourney('child');
  const { ending } = buildJourney('child');
  await waitFor(() => expect(journeyWindow()).toHaveFocus());
  expect(title()).toBe('');
  passSeconds(seconds.arrival);
  expect(title()).toBe('Vale');
  expect(stage()).toBe('traveling');
  expect(skipButton()).toHaveTextContent(journeyTexts.skip);
  passSeconds(seconds.wholeJourney);
  expect(title()).toBe(ending.title);
  expect(screen.getByText(ending.sentence)).toBeVisible();
  expect(stage()).toBe('arrived');
  expect(skipButton()).toHaveTextContent(journeyTexts.watchAgain);
  const texts = drawnTexts();
  expect(texts).toStrictEqual(expect.arrayContaining(['Ilha', 'Gil', 'Beto', 'Clara', 'Farol']));
  expect(texts).not.toContain('Longe');
  await skip();
  passSeconds(seconds.arrival);
  expect(title()).toBe('Vale');
});

test('starts again after the visitor leaves the page at the end', async () => {
  await openJourney('child');
  await skip();
  passSeconds(seconds.arrival);
  leavePage();
  expect(title()).toBe('');
  expect(skipButton()).toHaveTextContent(journeyTexts.skip);
  passSeconds(seconds.arrival);
  expect(title()).toBe('Vale');
});

test('keeps the chosen place and the middle of the journey when the visitor leaves', async () => {
  await openJourney('child');
  passSeconds(seconds.arrival);
  leavePage();
  expect(title()).toBe('Vale');
  await skip();
  passSeconds(seconds.arrival);
  await choosePlace('Vale');
  passSeconds(seconds.flight);
  leavePage();
  passSeconds(seconds.moment);
  expect(title()).toBe('Vale, Praia');
});

test('tells the journey again in still pictures with less motion', async () => {
  holdTimers();
  await openJourney('child', MotionPreference.REDUCED);
  const { ending, stops } = buildJourney('child');
  expect(title()).toBe(ending.title);
  await skip();
  for (const stop of stops) {
    expect(title()).toBe(stop.title);
    expect(skipButton()).toHaveTextContent(journeyTexts.skip);
    passTimers(stop.endTime - stop.startTime + seconds.instant);
  }
  expect(title()).toBe(ending.title);
  expect(skipButton()).toHaveTextContent(journeyTexts.watchAgain);
});

test('skips the still pictures', async () => {
  holdTimers();
  await openJourney('child', MotionPreference.REDUCED);
  const { ending } = buildJourney('child');
  await skip();
  await skip();
  expect(title()).toBe(ending.title);
  passTimers(seconds.longWait);
  expect(title()).toBe(ending.title);
});

test('chooses a place, leaves it, and opens one of its people', async () => {
  await openJourney('child');
  await skip();
  passSeconds(seconds.arrival);
  await choosePlace('Vale');
  passSeconds(seconds.flight);
  expect(placeButton('Vale')).toHaveAttribute('aria-pressed', 'true');
  expect(title()).toBe('Vale, Praia');
  await choosePlace('Vale');
  passSeconds(seconds.flight);
  expect(placeButton('Vale')).toHaveAttribute('aria-pressed', 'false');
  expect(title()).toBe(buildJourney('child').ending.title);
  await choosePlace('Ilha');
  await click(screen.getByRole('button', { name: 'Gil' }));
  expect(journeyActions.openPerson).toHaveBeenCalledWith('grandfather');
  await journeyGone();
});

test('puts the birthday flower on who has a birthday today', async () => {
  vi.useFakeTimers({ now: new Date(BIRTHDAY), toFake: ['Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const celebrated = { isDeceased: false, shortBirth: 'n. 10/05/1990' };
  setFamily({ ...familyWithPerson('grandfather', celebrated), mapReferences: sceneReferences });
  await openJourney('child', MotionPreference.REDUCED);
  await choosePlace('Ilha');
  const person = screen.getByRole('button', { name: 'Gil' });
  expect(within(person).getByTestId('flower')).toBeInTheDocument();
});

test('chooses the place under the finger', async () => {
  await openJourney('grandmother', MotionPreference.REDUCED);
  tapAt(CORNER_IN_PIXELS, CORNER_IN_PIXELS);
  expect(placeButton('Vale')).toHaveAttribute('aria-pressed', 'false');
  const pin = drawing().findLast(({ text }) => text === 'Vale');
  expect.assert(pin != null);
  const [, left, top] = pin.values;
  tapAt(Number(left), Number(top));
  expect(placeButton('Vale')).toHaveAttribute('aria-pressed', 'true');
});

test('moves the map with the finger only after the end', async () => {
  await openJourney('child');
  passSeconds(seconds.instant);
  fireEvent.wheel(canvas(), zoomIn);
  passSeconds(seconds.arrival);
  expect(title()).toBe('Vale');
  await skip();
  passSeconds(seconds.arrival);
  const scaleBefore = lastScale();
  forgetDrawing();
  fireEvent.wheel(canvas(), zoomIn);
  passSeconds(seconds.instant);
  const [first, ...others] = drawing().filter(({ name }) => name === 'scale');
  expect(lastScale()).toBeGreaterThan(scaleBefore);
  expect(others.at(-1)?.values).toStrictEqual(first?.values);
});

test('adds up the moves of the map made before the next frame', async () => {
  await openJourney('child');
  await skip();
  passSeconds(seconds.rest);
  const scaleAfter = (steps: ReadonlyArray<number>): number => {
    for (const deltaY of steps) {
      fireEvent.wheel(canvas(), { ...zoomIn, deltaY });
    }
    passSeconds(seconds.instant);
    return lastScale();
  };
  const once = scaleAfter([wheel.once]);
  scaleAfter([wheel.back]);
  expect(scaleAfter([wheel.half, wheel.half])).toBeCloseTo(once);
});

test('draws the still map again after a change of size', async () => {
  await openJourney('child', MotionPreference.REDUCED);
  const place = canvas();
  resizeJourney(NARROW_WIDTH_IN_PIXELS);
  forgetDrawing();
  fireEvent(place, new Event('resize'));
  expect(place).toHaveAttribute('width', String(NARROW_WIDTH_IN_PIXELS));
  expect(drawnTexts()).toContain(journeyTexts.ocean);
  await click(screen.getByRole('button', { name: pageCopy.close }));
  await journeyGone();
  forgetDrawing();
  fireEvent(place, new Event('resize'));
  expect(drawing()).toStrictEqual([]);
});

test('asks for the missing place', async () => {
  holdTimers();
  await openJourney('half', MotionPreference.REDUCED);
  await click(screen.getByRole('button', { name: journeyTexts.suggest }));
  passTimers(seconds.instant);
  expect(journeyActions.openSuggestion).toHaveBeenCalledWith('half');
});

test('asks where the parents met when nobody knows', async () => {
  holdTimers();
  setFamily({ ...sceneFamily, meetings: [] });
  await openJourney('child', MotionPreference.REDUCED);
  await click(screen.getByText(journeyTexts.suggest));
  passTimers(seconds.instant);
  expect(journeyActions.openSuggestion).toHaveBeenCalledWith('mother');
});

test('asks for nothing when every place is known', async () => {
  await openJourney('child', MotionPreference.REDUCED);
  expect(placeButton('Porto')).toBeInTheDocument();
  expect(screen.queryByText(journeyTexts.suggest)).toBeNull();
});

test('shows the encounter without a known place', async () => {
  setFamily({ ...sceneFamily, meetings: [] });
  await openJourney('child');
  passSeconds(seconds.encounter);
  expect(drawnTexts()).toStrictEqual(expect.arrayContaining(['Beto', 'Clara']));
});

test('closes with the button and with Escape, and gives the focus back', async () => {
  await openJourney('child', MotionPreference.REDUCED);
  fireEvent.click(journeyWindow());
  expect(journeyWindow()).toBeVisible();
  fireEvent.keyDown(journeyWindow(), { key: 'Escape' });
  await journeyGone();
  pageButton().focus();
  await settled(() => pageAction('openJourney')());
  await click(screen.getByRole('button', { name: pageCopy.close }));
  await journeyGone();
  await waitFor(() => expect(pageButton()).toHaveFocus());
});

test('gives the focus back when the window takes it again while it closes', async () => {
  await openJourney('child');
  await click(screen.getByRole('button', { name: pageCopy.close }));
  await journeyGone();
  pageButton().focus();
  await settled(() => pageAction('openJourney')());
  fireEvent.click(screen.getByRole('button', { name: pageCopy.close }));
  journeyWindow().focus();
  await journeyGone();
  expect(pageButton()).toHaveFocus();
});

test('lights the state of a person', async () => {
  const family = familyWithPerson('grandfather', { origin: { placeId: 'shore' } });
  setFamily({ ...family, mapReferences: [] });
  await openJourney('child');
  passSeconds(seconds.arrival);
  expect(drawing().map(({ name }) => name)).toContain('setLineDash');
});

test('shows an empty map when no place is known', async () => {
  await openJourney('mother');
  passSeconds(seconds.moment);
  expect(title()).toBe(buildJourney('mother').ending.title);
  expect(drawnTexts()).toContain(journeyTexts.ocean);
  await skip();
  passSeconds(seconds.moment);
  expect(stage()).toBe('arrived');
});
