import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { CanopyLayout, PlacedPerson } from '#source/client/tree/canopy-types';
import type { LayoutPosition } from '#source/client/tree/layout-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { UnionKind } from '#source/client/family/union-kind';
import { treeCopy } from '#source/client/texts/tree-texts';
import { growTo, isPersonInCanopy } from '#source/client/tree/canopy';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { budKey, chosenBuds } from '#source/client/tree/canopy-store';
import { LimbKind } from '#source/client/tree/canopy-types';
import { spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const allBranches = ['lago', 'bosque'];
const chainIds = [...Array.from({ length: 24 }).keys()].map((index) => `chain-${index}`);
const partners = ['companion', 'neighbor', 'traveler'];

function isOver(one: PlacedPerson, other: PlacedPerson): boolean {
  const isOverAcross = Math.abs(one.x - other.x) < (one.width + other.width) / 2;
  return isOverAcross && Math.abs(one.y - other.y) < one.height;
}

function placesOf(
  { positions }: CanopyLayout,
  ids: ReadonlyArray<string>,
): ReadonlyArray<LayoutPosition> {
  return ids.flatMap((id) => positions.get(id) ?? []);
}

function chainFamily(): Family {
  const people = chainIds.map((id, index) => stranger(id, { father: chainIds[index + 1] ?? '' }));
  return { ...sampleFamily, branches: [], people };
}

function familyWithPartners(spouses: ReadonlyArray<string>): Family {
  const people = [
    stranger('child', { relationships: spouses.map((id) => spouseOf(id)) }),
    ...spouses.map((id) => stranger(id)),
  ];
  return { ...sampleFamily, branches: [], people };
}

function stranger(id: string, changes: Partial<Person> = {}): Person {
  return {
    children: [],
    generation: 1,
    id,
    links: [],
    name: 'Ana Lago',
    notes: [],
    proof: Proof.FAMILY,
    relationships: [],
    shortBirth: '',
    ...changes,
  };
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.branches = allBranches;
  viewState.reach = Reach.DIRECT;
  viewState.rootId = 'child';
  viewState.view = ViewId.CANOPY;
  chosenBuds().clear();
});

test('puts the parents above the start person, the father on the left', () => {
  const layout = canopyLayout('child', Reach.DIRECT, allBranches);
  const places = placesOf(layout, ['grandfather', 'father', 'child', 'mother']);
  expect(new Set(layout.personIds)).toStrictEqual(
    new Set(['child', 'father', 'grandfather', 'grandmother', 'mother']),
  );
  const lefts = places.slice(1).map((place) => place.x);
  expect(places).toHaveLength(4);
  expect(lefts).toStrictEqual(lefts.toSorted((one, other) => one - other));
  const tops = new Set(places.map((place) => place.y));
  expect([...tops]).toStrictEqual([...tops].toSorted((one, other) => one - other));
});

test('keeps every card inside the world, without one over the other', () => {
  const layout = canopyLayout('child', Reach.COMPLETE, allBranches);
  const { placedPeople, worldHeight, worldWidth } = layout;
  const overlaps = placedPeople.filter((one, index) =>
    placedPeople.slice(index + 1).some((other) => isOver(one, other)),
  );
  expect(overlaps).toStrictEqual([]);
  const lefts = placedPeople.map((placed) => placed.x);
  const tops = placedPeople.map((placed) => placed.y);
  expect(Math.min(...lefts)).toBeGreaterThan(0);
  expect(Math.max(...lefts)).toBeLessThan(worldWidth);
  expect(Math.min(...tops)).toBeGreaterThan(0);
  expect(Math.max(...tops)).toBeLessThan(worldHeight);
  expect(new Set(layout.personIds)).toContain('half');
});

test('counts the closed siblings in a bud and grows to one of them', () => {
  const { buds } = canopyLayout('child', Reach.DIRECT, allBranches);
  const siblings = buds.find((bud) => bud.key === budKey(LimbKind.SIBLINGS, 'child'));
  expect(siblings?.isOpen).toBe(false);
  expect(siblings?.label).toBe(treeCopy.siblingCount(1, false));
  expect(isPersonInCanopy('half')).toBe(false);
  expect(growTo('half')).toBe(true);
  expect(isPersonInCanopy('half')).toBe(true);
});

test('forgets the opened buds when the filters change', () => {
  canopyLayout('child', Reach.DIRECT, allBranches);
  chosenBuds().set(budKey(LimbKind.PARENTS, 'child'), false);
  expect(canopyLayout('child', Reach.DIRECT, allBranches).personIds).toStrictEqual(['child']);
  canopyLayout('child', Reach.SIBLINGS, allBranches);
  expect(canopyLayout('child', Reach.DIRECT, allBranches).personIds).toContain('father');
});

test('hides who is outside the chosen branches', () => {
  const { personIds } = canopyLayout('child', Reach.COMPLETE, ['bosque']);
  expect(personIds).toContain('mother');
  expect(personIds).not.toContain('grandfather');
});

test('shows a missing parent as an empty place in the lines', () => {
  viewState.view = ViewId.LINES;
  const { vacancies } = canopyLayout('child', Reach.DIRECT, allBranches);
  const ofMother = vacancies.filter((vacancy) => vacancy.childId === 'mother');
  const sides = ofMother.map((vacancy) => vacancy.isFather);
  expect(sides).toStrictEqual([true, false]);
});

test('tells a couple that is not married', () => {
  const { unions } = canopyLayout('aunt', Reach.COMPLETE, allBranches);
  expect(unions).toContainEqual({
    firstId: 'aunt',
    kind: UnionKind.UNMARRIED,
    secondId: 'companion',
  });
});

test('gives each partner of the start person a place of their own', () => {
  setFamily(familyWithPartners(partners));
  const { placedPeople } = canopyLayout('child', Reach.DIRECT, allBranches);
  const places = new Map(placedPeople.map((placed) => [placed.id, placed.x]));
  const lefts = partners.map((id) => places.get(id));
  expect(lefts).not.toContain(undefined);
  expect(new Set(lefts).size).toBe(partners.length);
});

test('knows whether the last turn of growing reached the person', () => {
  setFamily(chainFamily());
  viewState.rootId = 'chain-0';
  const answers = chainIds.map((id) => {
    chosenBuds().clear();
    return growTo(id) === isPersonInCanopy(id);
  });
  expect(answers).not.toContain(false);
});
