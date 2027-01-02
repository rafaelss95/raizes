import { beforeEach, expect, test } from 'vitest';
import type { LazyPart } from '#source/client/app/lazy-parts';
import { StorageKey } from '#source/client/app/browser-storage';
import { firstScreenParts, guestParts, pageParts } from '#source/client/app/page-parts';
import { showControlsPage } from '#tests/client/controls/fakes/controls-page';

function actionsOf(parts: ReadonlyArray<LazyPart>): ReadonlyArray<string> {
  return parts.flatMap(({ actions }) => actions);
}

beforeEach(() => showControlsPage({ stored: { [StorageKey.OPENING]: 'seen' } }));

test.each([
  { actions: [], search: '' },
  { actions: ['openPeople', 'returnToPeople'], search: '?people=lago' },
  { actions: ['openQuestions'], search: '?mysteries' },
  { actions: ['renderMap', 'showRoute', 'openDates'], search: '?view=map&dates' },
  { actions: ['redrawView'], search: '?view=family' },
  { actions: ['redrawView'], search: '?view=fan' },
  { actions: ['redrawView'], search: '?view=generations' },
  { actions: ['openTree3D', 'renderTree3D', 'showInTree3D'], search: '?tree-3d=aunt' },
])('knows what the first screen of "$search" needs', ({ actions, search }) =>
  expect(actionsOf(firstScreenParts(search))).toStrictEqual(actions),
);

test('brings the opening film to a first visit', () => {
  showControlsPage();
  expect(actionsOf(firstScreenParts(''))).toStrictEqual(['showOpening', 'showPaths', 'openExport']);
});

test('brings a guest no window of the family', () => {
  const actions = actionsOf(guestParts());
  expect(actions).toContain('openPeople');
  expect(actions).toContain('renderMap');
  expect(actions).not.toContain('openBook');
  expect(actions).not.toContain('openEdit');
});

test('registers each action once', () => {
  const actions = actionsOf(pageParts);
  expect(new Set(actions).size).toBe(actions.length);
});
