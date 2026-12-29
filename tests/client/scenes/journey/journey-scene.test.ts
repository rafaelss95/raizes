import { beforeEach, expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { journeyCamera, journeyCameras } from '#source/client/scenes/journey/journey-cameras';
import { areaPlaceIds, placeButtonsHtml } from '#source/client/scenes/journey/journey-page';
import { originOf } from '#source/client/scenes/journey/journey-people';
import { buildJourney } from '#source/client/scenes/journey/journey-scene';
import {
  homeSentence,
  journeyTexts,
  meetingTitle,
  ownMeetingTitle,
  partialEndingSentence,
  unknownEndingTitle,
  viewerHomeSentence,
} from '#source/client/texts/journey-texts';
import { MissingFamilyError } from '#source/errors/missing-family-error';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

const INSTANT_IN_SECONDS = 0.001;
const screen = { height: 800, width: 1000 } as const;

beforeEach(() => {
  setFamily(sceneFamily);
  setViewer(null);
});

test('goes from the farthest generation to the person', () => {
  const { ending, isPlaceKnown, stops, total } = buildJourney('child');
  expect(stops.map(({ title }) => title)).toStrictEqual([
    'Vale',
    meetingTitle('Beto', 'Clara'),
    'Porto',
  ]);
  const [first, meeting, last] = stops;
  expect(first?.sourceIds).toStrictEqual(['grandfather']);
  expect(first?.sentence).toBe('Gil veio da Ilha. Beto nasceu no Vale, em 1970.');
  expect(meeting?.sentence).toContain('Eles se conheceram no Porto, em 1999.');
  expect(last?.isAlreadyThere).toBe(true);
  expect(last?.sentence).toBe(homeSentence('Ana Clara', 'no Porto'));
  expect(isPlaceKnown).toBe(true);
  expect(ending.title).toBe('Mais de 6 mil quilômetros até Ana Clara');
  expect(ending.sentence).toContain('3 lugares e 3 gerações');
  expect(total - Number(last?.endTime)).toBeGreaterThan(0);
});

test('speaks to the viewer', () => {
  setViewer('child');
  const [meeting, last] = buildJourney('child').stops.slice(1);
  expect(meeting?.title).toBe(ownMeetingTitle());
  expect(last?.sentence).toBe(viewerHomeSentence('no Porto'));
});

test('puts each stop after the previous one', () => {
  const { stops } = buildJourney('child');
  expect(stops.slice(1).map(({ startTime }) => startTime)).toStrictEqual(
    stops.slice(0, -1).map(({ endTime }) => endTime),
  );
  expect(stops.every(({ arrivalTime, endTime }) => endTime > arrivalTime)).toBe(true);
});

test('stays in one place when nobody moved', () => {
  const { ending, stops } = buildJourney('grandmother');
  expect(stops).toHaveLength(1);
  const [stop] = stops;
  expect(stop?.sentence).toBe('Helena é do Vale.');
  expect(ending.title).toBe('A viagem até Helena');
});

test('tells what is missing', () => {
  const unknown = buildJourney('mother');
  expect(unknown.stops).toStrictEqual([]);
  expect(unknown.ending.title).toBe(unknownEndingTitle('Clara'));
  const partial = buildJourney('half');
  expect(partial.isPlaceKnown).toBe(false);
  expect(partial.ending.sentence).toBe(partialEndingSentence('Caio'));
  expect(() => originOf('mother')).toThrow(MissingFamilyError);
});

test('joins a state to its city on the map', () => {
  setFamily(familyWithPerson('grandfather', { origin: { placeId: 'shore' } }));
  const scene = buildJourney('child');
  expect([...scene.onMap.keys()]).toStrictEqual(['valley', 'harbor']);
  expect(areaPlaceIds(scene, 'valley')).toStrictEqual(['shore']);
});

test('offers the places and asks for what is missing', () => {
  expect(placeButtonsHtml(buildJourney('child'))).toContain('data-place="harbor"');
  expect(placeButtonsHtml(buildJourney('child'))).not.toContain(journeyTexts.suggest);
  expect(placeButtonsHtml(buildJourney('half'))).toContain('data-tell="half"');
  setFamily({ ...sceneFamily, meetings: [] });
  expect(placeButtonsHtml(buildJourney('child'))).toContain('data-tell="mother"');
});

test('ends with every place on the screen', () => {
  const scene = buildJourney('child');
  const cameras = journeyCameras(scene, screen, 0);
  const end = journeyCamera(scene, cameras, scene.total);
  expect(end.width).toBeCloseTo(cameras.final.width);
  expect(end.x).toBeCloseTo(cameras.final.x);
});

test('closes in on the place of each arrival', () => {
  const scene = buildJourney('child');
  const cameras = journeyCameras(scene, screen, 0);
  for (const [index, stop] of scene.stops.entries()) {
    const camera = journeyCamera(scene, cameras, stop.endTime - 0.001);
    expect(camera.x).toBeCloseTo(Number(cameras.stops[index]?.arrival.x));
  }
});

test('moves without a jump to a person who is already there', () => {
  const scene = buildJourney('child');
  const cameras = journeyCameras(scene, screen, 0);
  const last = scene.stops.at(-1);
  expect.assert(last?.isAlreadyThere === true);
  const before = journeyCamera(scene, cameras, last.startTime - INSTANT_IN_SECONDS);
  const after = journeyCamera(scene, cameras, last.startTime + INSTANT_IN_SECONDS);
  expect(before.width).not.toBeCloseTo(Number(cameras.stops.at(-1)?.arrival.width));
  expect(after.width).toBeCloseTo(before.width);
});

test('shows the ocean when no place is known', () => {
  const scene = buildJourney('mother');
  expect(journeyCameras(scene, screen, 0).final.x).toBe(-52);
});
