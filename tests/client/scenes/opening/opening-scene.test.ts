import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { OpeningScene } from '#source/client/scenes/opening/opening-types';
import { setViewer } from '#source/client/app/viewer';
import { FilmStage } from '#source/client/design-system/film-ending';
import { setFamily } from '#source/client/family/family-store';
import { limbColor, SceneSide } from '#source/client/scenes/opening/night-colors';
import { openingDurations } from '#source/client/scenes/opening/opening-durations';
import { openingNarration } from '#source/client/scenes/opening/opening-narration';
import { birthTimeAt, grownLevels } from '#source/client/scenes/opening/opening-pace';
import { placedAncestors, shortName } from '#source/client/scenes/opening/opening-placement';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import {
  endingAt,
  litnessAt,
  openingGlowOpacity,
  openingView,
} from '#source/client/scenes/opening/opening-view';
import {
  ancestorCountText,
  descendantCountText,
  Greeting,
  greetingText,
  openingTexts,
  unknownAncestorsText,
} from '#source/client/texts/opening-texts';
import { repeatedAncestors } from '#tests/support/repeated-ancestors';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const QUIET_DAY = '2026-03-04T12:00:00';
const stage = { footer: 200, height: 800, top: 58, width: 1000 } as const;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(QUIET_DAY), toFake: ['Date'] });
  vi.stubGlobal('document', { createElement: () => ({ getContext: (): null => null }) });
  setFamily(sceneFamily);
  setViewer(null);
});

afterEach(() => {
  vi.useRealTimers();
});

test('places the father side on the left and the mother side on the right', () => {
  const people = placedAncestors('child');
  expect(people.map(({ id }) => id)).toStrictEqual([
    'child',
    'father',
    'grandfather',
    'grandmother',
    'mother',
  ]);
  const [child, father] = people;
  expect(child?.side).toBe(SceneSide.ROOT);
  expect(father?.x).toBeLessThan(0);
  expect(people.at(-1)?.x).toBeGreaterThan(0);
  expect(child?.endCount).toBe(3);
});

test('leans a lone parent to its side', () => {
  setFamily(familyWithPerson('child', { mother: '' }));
  const [, father] = placedAncestors('child');
  expect(father?.x).toBe(-16);
  setFamily(familyWithPerson('child', { father: '' }));
  const [, mother] = placedAncestors('child');
  expect(mother?.x).toBe(16);
});

test('keeps names apart when the same ancestors repeat through many generations', () => {
  setFamily(repeatedAncestors(11));
  const positions = positionsAt('person-0-0', 10);
  expect(positions).toStrictEqual(
    [...Array.from({ length: 1024 }).keys()].map((index) => (index - 511.5) * 54),
  );
});

test('opens the distance between parents to fit a long name', () => {
  setFamily(familyWithPerson('father', { name: 'Maximilianissimo Prado' }));
  const [left, right] = positionsAt('child', 1);
  const letterCount = shortName('father').length + shortName('mother').length;
  expect(letterCount).toBeGreaterThan(16);
  expect(Number(right) - Number(left)).toBeCloseTo(letterCount * 7.1 + 5);
});

test('builds the tree generation by generation', () => {
  const scene = buildOpeningScene('child', stage);
  expect(scene.depth).toBe(2);
  expect(scene.boxes).toHaveLength(3);
  expect(scene.nodes.filter(({ limbPoints }) => limbPoints.length > 0)).toHaveLength(4);
  expect(scene.leaves.length).toBeGreaterThan(100);
  expect(scene.arrival).toBeGreaterThan(scene.light);
  expect(buildOpeningScene('child', stage)).toStrictEqual(scene);
});

test('surrounds a person without known parents with leaves', () => {
  const scene = buildOpeningScene('grandfather', stage);
  expect(scene.depth).toBe(0);
  expect(scene.leaves).toHaveLength(64);
  expect(scene.descendantCount).toBe(3);
  expect(litnessAt(scene, 0, 99)).toBe(0);
});

test('keeps the whole tree on the screen', () => {
  const scene = buildOpeningScene('child', stage);
  const { placed } = openingView(scene, scene.arrival, stage);
  for (const node of scene.nodes) {
    const { x, y } = placed(node);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(stage.width);
    expect(y).toBeGreaterThan(stage.top);
    expect(y).toBeLessThan(stage.height - stage.footer);
  }
});

test('fills the screen with a tree of many generations', () => {
  setFamily(repeatedAncestors(10));
  const scene = buildOpeningScene('person-0-0', stage);
  const { placed } = openingView(scene, scene.arrival, stage);
  const points = scene.nodes.map((node) => placed(node));
  const heights = points.map(({ y }) => y);
  expect(Math.min(...points.map(({ x }) => x))).toBeGreaterThan(0);
  expect(Math.max(...points.map(({ x }) => x))).toBeLessThan(stage.width);
  expect(Math.min(...heights)).toBeGreaterThan(stage.top);
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(400);
});

test('keeps the order of a generation in a crowded tree', () => {
  setFamily(repeatedAncestors(10));
  const places = topPositions(buildOpeningScene('person-0-0', stage));
  expect(places).toHaveLength(512);
  expect(places).toStrictEqual(places.toSorted((one, other) => one - other));
});

test('leaves only the crown leaves where people are close together', () => {
  setFamily(repeatedAncestors(10));
  const { leaves, packedLeaves } = buildOpeningScene('person-0-0', stage);
  const moments = packedLeaves.map(({ moment }) => moment);
  expect(leaves.length).toBeGreaterThan(0);
  expect(packedLeaves.length).toBeLessThan(1022 * 31);
  expect(moments).toStrictEqual(moments.toSorted((one, other) => one - other));
});

test('keeps the opening short with many generations', () => {
  setFamily(repeatedAncestors(13));
  const { arrival, depth, nodes } = buildOpeningScene('person-0-0', stage);
  const births = [...new Set(nodes.map(({ birthTime }) => birthTime))].slice(1);
  const waits = births.slice(1).map((birth, index) => birth - Number(births[index]));
  expect(depth).toBe(12);
  expect(arrival).toBeLessThan(15);
  const [firstWait] = waits;
  expect(firstWait).toBeCloseTo(openingDurations.generation);
  expect(waits).toStrictEqual(waits.toSorted((one, other) => other - one));
});

test('moves the camera with the generation that is growing', () => {
  for (const depth of [3, 20]) {
    for (let level = 1; level <= depth; level += 1) {
      expect(grownLevels(depth, birthTimeAt(depth, level))).toBeCloseTo(level - 1);
    }
  }
  expect(grownLevels(20, 0)).toBe(0);
  expect(grownLevels(20, 99)).toBe(20);
});

test('lights the tree at the end', () => {
  const scene = buildOpeningScene('child', stage);
  expect(endingAt(scene, 0)).toBe(0);
  expect(endingAt(scene, scene.arrival + 1)).toBe(1);
  expect(openingGlowOpacity(scene, scene.arrival + 3)).toBeCloseTo(1);
  expect(litnessAt(scene, 0, scene.arrival + 1)).toBe(1);
  expect(limbColor(0)).toBe('rgb(150,118,88)');
  expect(limbColor(1)).toBe('rgb(236,200,140)');
});

test('tells the story from the greeting to the end', () => {
  const scene = buildOpeningScene('child', stage);
  expect(openingNarration(scene, 0).caption).toBe('');
  const greeting = openingNarration(scene, 0.7);
  expect(greeting.caption).toBe(greetingText('Ana Clara', Greeting.NAME));
  expect(greeting.stage).toBe(FilmStage.GREETING);
  const end = openingNarration(scene, scene.arrival + 2);
  expect(end.ancestorCount).toBe(4);
  expect(end.sentence).toBe(ancestorCountText(4, 'Ana Clara'));
  expect(end.stage).toBe(FilmStage.READY);
  expect(end.extra).toBe('');
});

test('greets the viewer and names each generation', () => {
  setViewer('child');
  const scene = buildOpeningScene('child', stage);
  expect(openingNarration(scene, 0.7).caption).toBe(greetingText('Ana Clara', Greeting.VIEWER));
  const second = scene.nodes.find(({ id }) => id === 'mother');
  const first = Number(second?.appearsAt);
  expect(openingNarration(scene, first).extra).toBe('seus pais');
  expect(openingNarration(scene, first).sentence).toBe(ancestorCountText(2, openingTexts.you));
});

test('says that one person came while only one appeared', () => {
  const scene = buildOpeningScene('child', stage);
  const father = scene.nodes.find(({ id }) => id === 'father');
  const { ancestorCount, sentence } = openingNarration(scene, Number(father?.appearsAt));
  expect(ancestorCount).toBe(1);
  expect(sentence).toBe(ancestorCountText(1, 'Ana Clara'));
});

test('counts once an ancestor of both sides', () => {
  setFamily(familyWithPerson('mother', { father: 'grandfather', mother: 'grandmother' }));
  const scene = buildOpeningScene('child', stage);
  expect(scene.nodes).toHaveLength(7);
  const end = openingNarration(scene, scene.arrival + 2);
  expect(end.ancestorCount).toBe(4);
  expect(end.sentence).toBe(ancestorCountText(4, 'Ana Clara'));
});

test('shows every face of a crowded generation before the end', () => {
  setFamily(wideFamily);
  const { arrival, nodes } = buildOpeningScene('great-grandchild', stage);
  const latest = Math.max(...nodes.map(({ appearsAt }) => appearsAt));
  expect(latest + openingDurations.reveal).toBeLessThan(arrival);
});

test('counts the descendants of a person without known parents', () => {
  const scene = buildOpeningScene('grandfather', stage);
  const end = openingNarration(scene, scene.arrival + 2);
  expect(end.ancestorCount).toBeNull();
  expect(end.sentence).toBe(unknownAncestorsText('Gil'));
  expect(end.extra).toBe(descendantCountText(3));
});

function positionsAt(id: string, searchedLevel: number): ReadonlyArray<number> {
  return placedAncestors(id).flatMap(({ level, x }) => (level === searchedLevel ? [x] : []));
}

function topPositions({ depth, nodes }: OpeningScene): ReadonlyArray<number> {
  return nodes.flatMap(({ level, x }) => (level === depth ? [x] : []));
}
