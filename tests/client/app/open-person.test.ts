import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openPerson, runSearch, setRootPerson } from '#source/client/app/open-person';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { reachTexts } from '#source/client/texts/controls-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { familyWithPerson } from '#tests/support/scene-family';

function search(text: string): void {
  controlOf('search').value = text;
  runSearch();
}

test.each(Object.values(ViewId))('ignores a stranger in the view %s', (view) => {
  openWholePage({ search: `?view=${view}` });
  openPerson('stranger');
  expect(controlOf('person-panel').hidden).toBe(true);
});

test('finds first the person whose name starts with the text', () => {
  openWholePage();
  search('clara');
  expect(viewState.selectedId).toBe('mother');
});

test('grows the branch that hides a person', () => {
  openWholePage();
  expect(personIdsIn('[data-element="world"] .card')).not.toContain('half');
  openPerson('half');
  expect(personIdsIn('[data-element="world"] .card.selected')).toStrictEqual(['half']);
  expect(controlOf('person-panel').textContent).toContain('Caio Vale Lago');
  expect(viewState.reach).toBe(Reach.DIRECT);
});

test('shows again the branches that hide a person and offers the way back', () => {
  openWholePage({ search: '?branches=bosque' });
  openPerson('grandfather');
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(personIdsIn('[data-element="world"] .card.selected')).toStrictEqual(['grandfather']);
  expect(controlOf('notice-text').textContent).toBe(reachTexts.widened('Gil Lago Filho'));
  controlOf('notice-undo').click();
  expect(viewState).toMatchObject({ branches: ['bosque'], selectedId: null });
  expect(personIdsIn('[data-element="world"] .card')).not.toContain('grandfather');
});

test('changes the start person to reach someone from another family', () => {
  const family = structuredClone(familyWithPerson('companion', { partner: '' }));
  for (const aunt of family.people.filter(({ id }) => id === 'aunt')) {
    Object.assign(aunt, { partner: '' });
  }
  openWholePage({ family, search: '?start=companion' });
  openPerson('father');
  expect(viewState.rootId).toBe('child');
  expect(controlOf('notice-text').textContent).toBe(reachTexts.viewingAs('Ana Clara', 'Beto Lago'));
  controlOf('notice-undo').click();
  expect(viewState.rootId).toBe('companion');
});

test('opens a person on the fan, and one that the fan does not draw', () => {
  openWholePage({ search: '?view=fan' });
  openPerson('grandmother');
  expect(personIdsIn('[data-element="world"] .sector.selected')).toStrictEqual(['grandmother']);
  openPerson('aunt');
  expect(controlOf('person-panel').textContent).toContain('Eva do Bosque');
  expect(controlsMatching('[data-element="world"] .sector.selected')).toHaveLength(0);
});

test('brings the family of a person to the middle', () => {
  openWholePage({ search: '?view=family' });
  openPerson('grandfather');
  expect(controlMatching('[data-element="reading-pane"] h2').textContent).toBe('Gil Lago Filho');
});

test('goes to the line of a person in the generations', () => {
  openWholePage({ search: '?view=generations&branches=bosque' });
  openPerson('grandfather');
  expect(viewState.branches).toStrictEqual(['lago', 'bosque']);
  expect(controlMatching('[data-branch="lago"]').getAttribute('aria-selected')).toBe('true');
  expect(controlOf('filters-badge').hidden).toBe(true);
  expect(controlOf('person-panel').textContent).toContain('Gil Lago Filho');
  openPerson('father');
  expect(viewState.selectedId).toBe('father');
});

test.each([
  { changes: {}, found: 'dora', id: 'stepmother' },
  { changes: { registry: 'Registered Name' }, found: 'registered', id: 'grandmother' },
  { changes: { searchNames: ['Vovo'] }, found: 'vovo', id: 'grandmother' },
  { changes: { notes: ['Lived by the sea'] }, found: 'the SEA', id: 'grandmother' },
])('finds $id by "$found"', ({ changes, found, id }) => {
  openWholePage({ family: familyWithPerson(id, changes) });
  search(found);
  expect(viewState.selectedId).toBe(id);
  expect(controlOf('person-panel').hidden).toBe(false);
});

test.each(['', '   ', 'nobody'])('selects no one for the search "%s"', (text) => {
  openWholePage();
  search(text);
  expect(viewState.selectedId).toBeNull();
});

test('widens the tree to show who the search finds', () => {
  openWholePage({
    family: familyWithPerson('half', { isCollateral: true }),
    search: '?start=mother&branches=bosque',
  });
  search('Caio');
  expect(viewState).toMatchObject({ reach: Reach.COMPLETE, selectedId: 'half' });
  expect(personIdsIn('[data-element="world"] .card.selected')).toStrictEqual(['half']);
});

test('finds a person without changing the filters of a view for reading', () => {
  openWholePage({ search: '?view=generations&reach=siblings' });
  search('Gil');
  expect(viewState).toMatchObject({ reach: Reach.SIBLINGS, selectedId: 'grandfather' });
});

test('keeps the new start person and draws the tree from them', () => {
  openWholePage();
  setRootPerson('father');
  expect(controlMatching('[data-element="world"] [data-id="father"]').textContent).toContain(
    treeCopy.shortRoot,
  );
  expect(storedText(StorageKey.START_PERSON)).toBe('father');
});

test('puts the new start person in the middle of the family', () => {
  openWholePage({ search: '?view=family&person=grandfather' });
  setRootPerson('mother');
  expect(controlMatching('[data-element="reading-pane"] h2').textContent).toBe('Clara do Bosque');
});
