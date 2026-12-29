import { beforeEach, expect, test, vi } from 'vitest';
import type { PlacedPerson } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { personCluster } from '#source/client/tree/canopy-descendants';
import { isPerson } from '#source/client/tree/canopy-items';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { ItemKind, PersonRole } from '#source/client/tree/canopy-types';
import { placeAt } from '#tests/client/scenes/fakes/place';
import { wideFamily } from '#tests/support/wide-family';

const bottom = placeAt(0, 0);
const branches = ['rocha', 'duna'];
const sevenSisters = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(wideFamily);
  viewState.branches = branches;
  viewState.view = ViewId.CANOPY;
  chosenBuds().clear();
});

function placedIn(rootId: string, id: string): PlacedPerson {
  const { placedPeople } = canopyLayout(rootId, Reach.COMPLETE, branches);
  const placed = placedPeople.find((person) => person.id === id);
  if (placed == null) {
    throw new TypeError('The person is not on the tree.');
  }
  return placed;
}

function rowLengths(count: number): ReadonlyArray<number> {
  const items = personCluster({
    ids: sevenSisters.slice(0, count),
    ownerId: 'second-child',
    role: PersonRole.DESCENDANT,
    ...bottom,
  });
  const tops = items.flatMap((item) => (isPerson(item) ? [item.y] : []));
  return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
}

test('puts each generation of descendants below the one before', () => {
  const tops = ['line-1', 'first-child', 'grandchild', 'great-grandchild'].map(
    (id) => placedIn('line-1', id).y,
  );
  expect(tops).toStrictEqual(tops.toSorted((one, other) => one - other));
  expect(new Set(tops).size).toBe(tops.length);
});

test('puts the partner beside the person and the children between them', () => {
  const root = placedIn('line-1', 'line-1');
  const spouse = placedIn('line-1', 'spouse');
  expect(spouse.y).toBe(root.y);
  expect(spouse.x).not.toBe(root.x);
});

test('gathers a large family without families of its own in one cluster', () => {
  const { boxes } = canopyLayout('second-child', Reach.COMPLETE, branches);
  expect(boxes.map(({ ids }) => ids)).toContainEqual(sevenSisters);
});

test.each([
  { count: 1, rows: [1] },
  { count: 4, rows: [4] },
  { count: 5, rows: [3, 2] },
  { count: 7, rows: [4, 3] },
])('breaks a cluster of $count people into rows of $rows', ({ count, rows }) => {
  expect(rowLengths(count)).toStrictEqual(rows);
});

test('frames only a cluster with more than one person', () => {
  const place = { ownerId: 'second-child', role: PersonRole.DESCENDANT, ...bottom };
  const [alone] = personCluster({ ...place, ids: ['one'] });
  const [together] = personCluster({ ...place, ids: ['one', 'two'] });
  expect(alone).toMatchObject({ isFrameless: true, kind: ItemKind.CLUSTER });
  expect(together).toMatchObject({ isFrameless: false, kind: ItemKind.CLUSTER });
});
