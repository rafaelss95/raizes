import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openPerson, setRootPerson } from '#source/client/app/open-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { openingConfirmations } from '#source/client/controls/confirmation-filter';
import { filtersState } from '#source/client/controls/filters-state';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { firmestFirst } from '#source/client/family/path-level';
import { reachTexts } from '#source/client/texts/controls-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { markedPersonIds, openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

test.each(Object.values(ViewId))('ignores a stranger in the view %s', (view) => {
  openWholePage({ search: `?view=${view}` });
  openPerson('stranger');
  expect(controlOf('person-panel').hidden).toBe(true);
});

test('grows the branch that hides a person', () => {
  openWholePage();
  expect(personIdsIn({ inside: 'world', part: 'card' })).not.toContain('half');
  openPerson('half');
  expect(markedPersonIds('selected', { inside: 'world', part: 'card' })).toStrictEqual(['half']);
  expect(controlOf('person-panel').getAttribute('aria-label')).toContain('Caio Vale Lago');
  expect(viewState.reach).toBe(Reach.DIRECT);
});

test('shows again the branches that hide a person and offers the way back', () => {
  openWholePage({ search: '?branches=bosque' });
  openPerson('grandfather');
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(markedPersonIds('selected', { inside: 'world', part: 'card' })).toStrictEqual([
    'grandfather',
  ]);
  expect(messageState.current().notice.text).toBe(reachTexts.widened('Gil Lago Filho'));
  undoFromNotice();
  expect(viewState).toMatchObject({ branches: ['bosque'], selectedId: null });
  expect(personIdsIn({ inside: 'world', part: 'card' })).not.toContain('grandfather');
});

test.each([
  ViewId.CANOPY,
  ViewId.FAN,
  ViewId.GENERATIONS,
  ViewId.LINES,
  ViewId.MAP,
  ViewId.TREE_3D,
])('shows the probable when one of them opens in the view %s', (view) => {
  openWholePage({ family: probableFamily(), search: `?view=${view}` });
  expect(viewState.confirmations).toStrictEqual(openingConfirmations);
  openPerson('grandfather');
  expect(viewState.confirmations).toStrictEqual(firmestFirst);
});

test('shows a probable person from a link, and goes back to the opening', () => {
  openWholePage({ family: probableFamily(), search: '?person=grandfather' });
  expect(markedPersonIds('selected', { inside: 'world', part: 'card' })).toStrictEqual([
    'grandfather',
  ]);
  expect(viewState.reach).toBe(Reach.DIRECT);
  undoFromNotice();
  expect(viewState.confirmations).toStrictEqual(openingConfirmations);
  expect(personIdsIn({ inside: 'world', part: 'card' })).not.toContain('grandfather');
});

test('changes the start person to reach someone from another family', () => {
  const family = familyWithLooseCompanion();
  openWholePage({ family, search: '?start=companion' });
  openPerson('father');
  expect(viewState.rootId).toBe('child');
  expect(messageState.current().notice.text).toBe(reachTexts.viewingAs('Ana Clara', 'Beto Lago'));
  undoFromNotice();
  expect(viewState.rootId).toBe('companion');
});

test('keeps the filters when a person has no card on the tree', () => {
  const family = familyWithLooseCompanion();
  openWholePage({ family });
  openPerson('half');
  const cardIds = personIdsIn({ inside: 'world', part: 'card' });
  openPerson('companion');
  expect(personIdsIn({ inside: 'world', part: 'card' })).toStrictEqual(cardIds);
  expect(viewState).toMatchObject({
    reach: Reach.DIRECT,
    rootId: 'child',
    selectedId: 'companion',
  });
  expect(controlOf('person-panel').hidden).toBe(false);
  expect(messageState.current().notice.text).toBe(reachTexts.unplaced(personOf('companion').name));
});

test('opens a person on the fan, and one that the fan does not draw', () => {
  openWholePage({ search: '?view=fan' });
  openPerson('grandmother');
  expect(markedPersonIds('selected', { inside: 'world', role: 'button' })).toStrictEqual([
    'grandmother',
  ]);
  openPerson('aunt');
  expect(controlOf('person-panel').getAttribute('aria-label')).toContain('Eva do Bosque');
  expect(markedPersonIds('selected', { inside: 'world', role: 'button' })).toHaveLength(0);
});

test('brings the family of a person to the middle', () => {
  openWholePage({ search: '?view=family' });
  openPerson('grandfather');
  expect(controlLike({ inside: 'reading-pane', role: 'heading' }).textContent).toBe(
    'Gil Lago Filho',
  );
});

test('goes to the line of a person in the generations', () => {
  openWholePage({ search: '?view=generations&branches=bosque' });
  openPerson('grandfather');
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(filtersState.current().filterCount).toBe(1);
  expect(controlOf('person-panel').getAttribute('aria-label')).toContain('Gil Lago Filho');
  openPerson('father');
  expect(viewState.selectedId).toBe('father');
});

test('widens the tree to show a distant relative', () => {
  openWholePage({
    family: familyWithPerson('half', { isCollateral: true }),
    search: '?start=mother&branches=bosque',
  });
  openPerson('half');
  expect(viewState).toMatchObject({ reach: Reach.COMPLETE, selectedId: 'half' });
  expect(markedPersonIds('selected', { inside: 'world', part: 'card' })).toStrictEqual(['half']);
});

test('opens a person without changing the filters of a view for reading', () => {
  openWholePage({ search: '?view=generations&reach=siblings' });
  openPerson('grandfather');
  expect(viewState).toMatchObject({ reach: Reach.SIBLINGS, selectedId: 'grandfather' });
});

test('keeps the new start person and draws the tree from them', () => {
  openWholePage();
  setRootPerson('father');
  expect(controlLike({ data: { id: 'father' }, inside: 'world' }).textContent).toContain(
    treeCopy.shortRoot,
  );
  expect(storedText(StorageKey.START_PERSON)).toBe('father');
});

test('puts the new start person in the middle of the family', () => {
  openWholePage({ search: '?view=family&person=grandfather' });
  setRootPerson('mother');
  expect(controlLike({ inside: 'reading-pane', role: 'heading' }).textContent).toBe(
    'Clara do Bosque',
  );
});

function familyWithLooseCompanion(): Family {
  const family = structuredClone(familyWithPerson('companion', { relationships: [] }));
  for (const aunt of family.people.filter(({ id }) => id === 'aunt')) {
    Object.assign(aunt, { relationships: [] });
  }
  return family;
}

function probableFamily(): Family {
  return familyWithPerson('father', { parentageProof: Proof.PROBABLE });
}
