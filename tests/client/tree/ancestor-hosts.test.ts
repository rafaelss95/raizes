import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { CanopyLayout, Limb, PlacedPerson } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { budKey, chosenBuds } from '#source/client/tree/canopy-store';
import { LimbKind, LimbPart, PersonRole } from '#source/client/tree/canopy-types';
import { linesDrawingHtml } from '#source/client/tree/lines-drawing';
import {
  familyAcrossUnions,
  familyOfCousins,
  familyWithDistantHalfSibling,
  familyWithMarriedCollaterals,
  familyWithMarriedCousins,
  familyWithMarriedUncle,
  familyWithRelatedHalfSibling,
  familyWithUnevenLines,
} from '#tests/support/shared-ancestors';

const BROTHER_COUNT = 3;
const page = { documentElement: { dataset: { theme: 'light' } } };
const views = [ViewId.CANOPY, ViewId.LINES];
const crossedFamilies = [
  { family: familyWithMarriedCollaterals, name: 'two married collaterals' },
  { family: familyWithMarriedCousins, name: 'two married cousins' },
  { family: familyWithRelatedHalfSibling, name: 'a half-sibling of two lines' },
];

function wholeLayout(): CanopyLayout {
  return canopyLayout('child', Reach.COMPLETE, []);
}

function childrenTiedTo(parent: string): ReadonlyArray<string> {
  return wholeLayout().limbs.flatMap(({ childId, parentId, part }) =>
    part === LimbPart.FORK && parentId === parent && childId !== parent ? [childId] : [],
  );
}

function forksOf(limbs: ReadonlyArray<Limb>, id: string): ReadonlyArray<Limb> {
  return limbs.filter(({ childId, part }) => part === LimbPart.FORK && childId === id);
}

function overlapsOf(people: ReadonlyArray<PlacedPerson>): ReadonlyArray<PlacedPerson> {
  return people.filter((one, index) =>
    people
      .slice(index + 1)
      .some(
        (other) =>
          Math.abs(one.x - other.x) < (one.width + other.width) / 2 &&
          Math.abs(one.y - other.y) < one.height,
      ),
  );
}

function relativesIn({ people }: Family): ReadonlyArray<string> {
  return people.flatMap(({ id }) => (id.startsWith('late-') ? [] : [id]));
}

function topOf(id: string): number {
  return wholeLayout().positions.get(id)?.y ?? 0;
}

function withProofs(family: Family, proofs: ReadonlyMap<string, Proof>): Family {
  const people = family.people.map((person) => {
    const { proof = person.proof } = { proof: proofs.get(person.id) };
    return { ...person, proof };
  });
  return { ...family, people };
}

beforeEach(() => {
  vi.stubGlobal('document', page);
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(familyOfCousins());
  viewState.branches = [];
  viewState.rootId = 'child';
  viewState.view = ViewId.CANOPY;
  chosenBuds().clear();
});

test.each(views)('draws a shared ancestor and their children once in the view "%s"', (view) => {
  viewState.view = view;
  const { personIds } = wholeLayout();
  expect(personIds.toSorted()).toStrictEqual([...new Set(personIds)].toSorted());
  expect(personIds).toContain('third-brother');
  expect(personIds).toContain('elder-wife');
});

test('ties the shared ancestor to the child of each side', () => {
  expect(childrenTiedTo('elder').toSorted()).toStrictEqual(['first-brother', 'second-brother']);
});

test('puts who is in two generations above the children of both', () => {
  setFamily(familyWithUnevenLines());
  const { personIds } = wholeLayout();
  expect(new Set(personIds).size).toBe(personIds.length);
  expect(topOf('elder')).toBeLessThan(topOf('second-brother'));
  expect(topOf('second-brother')).toBeLessThan(topOf('father'));
  expect(childrenTiedTo('elder').toSorted()).toStrictEqual(['father', 'second-brother']);
});

test('keeps an ancestor out of the place of a spouse of another relative', () => {
  setFamily(familyWithMarriedUncle());
  const { personIds } = wholeLayout();
  expect(personIds.filter((id) => id === 'mother')).toHaveLength(1);
  expect(personIds).toContain('third-brother');
});

test('counts the siblings of the shared line in only one bud', () => {
  const keys = wholeLayout().buds.map((bud) => bud.key);
  expect(keys.filter((key) => key.endsWith('-brother'))).toStrictEqual([
    budKey(LimbKind.SIBLINGS, 'first-brother'),
  ]);
});

test('draws the lines of both sides to the shared ancestor, with dashes where a link is probable', () => {
  setFamily(withProofs(familyOfCousins(), new Map([['second-brother', Proof.PROBABLE]])));
  viewState.view = ViewId.LINES;
  const html = linesDrawingHtml(wholeLayout());
  const [ofElder, ofWife] = ['elder', 'elder-wife'].map((id) =>
    html.split('/>').filter((path) => path.includes(`data-parent="${id}"`)),
  );
  expect(ofElder).toHaveLength(BROTHER_COUNT);
  expect(ofElder?.map((path) => path.includes('stroke-dasharray'))).toStrictEqual(
    ofElder?.map((path) => path.includes('data-child="second-brother"')),
  );
  expect(ofWife).toHaveLength(BROTHER_COUNT - 1);
});

test.each(views)('keeps a shared sibling beside the nearer relative in the view "%s"', (view) => {
  setFamily(familyWithUnevenLines());
  viewState.view = view;
  const { buds, personIds, positions } = canopyLayout('child', Reach.SIBLINGS, []);
  const ofUncle = buds.filter((bud) => bud.reach.has('third-brother'));
  expect(personIds.filter((id) => id === 'third-brother')).toHaveLength(1);
  expect(positions.get('third-brother')?.y).toBe(positions.get('father')?.y);
  expect(ofUncle.map((bud) => bud.key)).toStrictEqual([budKey(LimbKind.SIBLINGS, 'father')]);
});

test('closes and opens the shared sibling in the same bud', () => {
  setFamily(familyWithUnevenLines());
  const key = budKey(LimbKind.SIBLINGS, 'father');
  canopyLayout('child', Reach.SIBLINGS, []);
  chosenBuds().set(key, false);
  const closed = canopyLayout('child', Reach.SIBLINGS, []);
  expect(closed.personIds).not.toContain('third-brother');
  expect(closed.buds.find((bud) => bud.reach.has('third-brother'))?.key).toBe(key);
  chosenBuds().set(key, true);
  expect(canopyLayout('child', Reach.SIBLINGS, []).personIds).toContain('third-brother');
});

test.each(views)('draws the other parent of a distant half-sibling in the view "%s"', (view) => {
  setFamily(familyWithDistantHalfSibling());
  viewState.view = view;
  const { limbs, personIds, placedPeople } = canopyLayout('child', Reach.SIBLINGS, []);
  const forks = forksOf(limbs, 'half-sibling');
  expect(new Set(personIds).size).toBe(personIds.length);
  expect(forks.map((fork) => fork.parentId)).toStrictEqual(['half-sibling', 'elder', 'later-wife']);
  expect(overlapsOf(placedPeople)).toStrictEqual([]);
});

test('leaves the shared sibling with the host when nobody opens siblings at first', () => {
  setFamily(familyWithUnevenLines());
  const { buds, personIds } = canopyLayout('child', Reach.DIRECT, []);
  const ofUncle = buds.filter((bud) => bud.reach.has('third-brother'));
  expect(personIds).not.toContain('third-brother');
  expect(ofUncle.map((bud) => bud.isOpen)).toStrictEqual([false]);
});

test.each(views)('ties a half-sibling to both of their own parents in the view "%s"', (view) => {
  setFamily(familyAcrossUnions());
  viewState.view = view;
  const { personIds } = wholeLayout();
  expect(new Set(personIds).size).toBe(personIds.length);
  expect(childrenTiedTo('first-wife')).toContain('half-sibling');
  expect(childrenTiedTo('second-husband')).toContain('half-sibling');
});

test.each(
  crossedFamilies.flatMap(({ family, name }) => views.map((view) => ({ family, name, view }))),
)('draws each person once with $name in the view "$view"', ({ family, view }) => {
  const crossed = family();
  setFamily(crossed);
  viewState.view = view;
  const { personIds, placedPeople } = wholeLayout();
  const everyone = relativesIn(crossed);
  expect(personIds.toSorted()).toStrictEqual(everyone.toSorted());
  expect(overlapsOf(placedPeople)).toStrictEqual([]);
});

test('keeps the spouse and the children beside the person at the center', () => {
  setFamily(familyWithMarriedCousins());
  const { placedPeople } = wholeLayout();
  const roles = new Map(placedPeople.map(({ id, role }) => [id, role]));
  expect(roles.get('cousin')).toBe(PersonRole.PARTNER);
  expect(roles.get('daughter')).toBe(PersonRole.DESCENDANT);
});

test('ties a half-sibling to a parent drawn on another line', () => {
  setFamily(familyWithRelatedHalfSibling());
  expect(childrenTiedTo('sister')).toContain('half-sibling');
});
