import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { viewState, ViewId } from '#source/client/app/view-state';
import { selectPerson } from '#source/client/panel/person-panel';
import { storedView, switchView } from '#source/client/views/switch-view';
import { watchSuggestionOpening } from '#tests/client/app/fakes/suggestion-opening';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf, controlsLike } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';

const OPENED_VIEW_COUNT = 2;

test.each([
  { isReading: false, view: ViewId.FAN },
  { isReading: false, view: ViewId.LINES },
  { isReading: true, view: ViewId.FAMILY },
  { isReading: true, view: ViewId.GENERATIONS },
])('changes to the view $view and remembers it', ({ isReading, view }) => {
  const { history } = openWholePage();
  switchView(view);
  expect(viewState.view).toBe(view);
  expect(controlOf('reading-pane').hidden).toBe(!isReading);
  expect(controlOf('viewport').hidden).toBe(isReading);
  expect(storedText(StorageKey.VIEW)).toBe(view);
  expect(storedView()).toBe(view);
  expect(history.address.search).toBe(`?view=${view}`);
  expect(history).toHaveLength(OPENED_VIEW_COUNT);
});

test('stays in the same view', () => {
  openWholePage();
  switchView(ViewId.CANOPY);
  expect(storedText(StorageKey.VIEW)).toBeNull();
  expect(storedView()).toBe(ViewId.CANOPY);
});

test('takes the open person to the next view and closes the panel', () => {
  openWholePage();
  selectPerson('grandfather');
  switchView(ViewId.FAMILY);
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
  expect(controlLike({ inside: 'reading-pane', role: 'heading' }).textContent).toBe(
    'Gil Lago Filho',
  );
  switchView(ViewId.GENERATIONS);
  expect(
    controlsLike({ data: { level: anyValue }, inside: 'reading-pane' }).length,
  ).toBeGreaterThan(1);
});

test('grows the tree to the person in focus in the family', () => {
  openWholePage({ search: '?view=family&person=half' });
  switchView(ViewId.CANOPY);
  expect(personIdsIn({ inside: 'world', part: 'card' })).toContain('half');
});

test('answers each kind of link of the reading views', () => {
  openWholePage({ search: '?view=family' });
  const opening = watchSuggestionOpening();
  controlLike({ data: { focus: 'mother' }, inside: 'reading-pane' }).fire('click');
  expect(viewState.focusedId).toBe('mother');
  controlLike({ data: { suggest: 'mother' }, inside: 'reading-pane' }).fire('click');
  expect(opening).toHaveBeenCalledExactlyOnceWith('mother');
  controlLike({ data: { personRow: 'mother' }, inside: 'reading-pane' }).fire('click');
  expect(viewState.selectedId).toBe('mother');
  controlOf('reading-pane').click();
  expect(viewState.selectedId).toBe('mother');
});
