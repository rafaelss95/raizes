import { expect, test } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { viewState, ViewId } from '#source/client/app/view-state';
import { selectPerson } from '#source/client/panel/person-panel';
import { viewCopy } from '#source/client/texts/view-texts';
import { storedView, switchView } from '#source/client/views/switch-view';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';

function pressedView(): ReadonlyArray<string | undefined> {
  return controlsMatching('[data-element="views"] [aria-pressed="true"]').map(
    ({ dataset }) => dataset.view,
  );
}

test.each([
  { isReading: false, view: ViewId.FAN },
  { isReading: false, view: ViewId.LINES },
  { isReading: true, view: ViewId.FAMILY },
  { isReading: true, view: ViewId.GENERATIONS },
])('changes to the view $view and remembers it', ({ isReading, view }) => {
  const { history } = openWholePage();
  controlMatching(`[data-element="views"] [data-view="${view}"]`).fire('click');
  expect(pressedView()).toStrictEqual([view]);
  expect(controlOf('reading-pane').hidden).toBe(!isReading);
  expect(controlOf('viewport').hidden).toBe(isReading);
  expect(storedText(StorageKey.VIEW)).toBe(view);
  expect(storedView()).toBe(view);
  expect(history.address.search).toBe(`?view=${view}`);
  expect(history).toHaveLength(1);
});

test('stays in the same view, and ignores the space between the buttons', () => {
  openWholePage();
  switchView(ViewId.CANOPY);
  controlOf('views').click();
  expect(storedText(StorageKey.VIEW)).toBeNull();
  expect(storedView()).toBe(ViewId.CANOPY);
});

test('explains the fan with its own hint', () => {
  openWholePage({ search: '?view=fan' });
  expect(controlOf('hint').textContent).toBe(viewCopy.fanHint);
  switchView(ViewId.LINES, true);
  expect(controlOf('hint').textContent).toBe(viewCopy.treeHint);
});

test('takes the open person to the next view and closes the panel', () => {
  openWholePage();
  selectPerson('grandfather');
  switchView(ViewId.FAMILY);
  expect(viewState.selectedId).toBeNull();
  expect(controlOf('person-panel').hidden).toBe(true);
  expect(controlMatching('[data-element="reading-pane"] h2').textContent).toBe('Gil Lago Filho');
  switchView(ViewId.GENERATIONS);
  expect(controlsMatching('[data-element="reading-pane"] .generation').length).toBeGreaterThan(1);
});

test('grows the tree to the person in focus in the family', () => {
  openWholePage({ search: '?view=family&person=half' });
  switchView(ViewId.CANOPY);
  expect(personIdsIn('[data-element="world"] .card')).toContain('half');
});

test('answers each kind of link of the reading views', () => {
  openWholePage({ search: '?view=family' });
  controlMatching('[data-element="reading-pane"] [data-focus="mother"]').fire('click');
  expect(viewState.focusedId).toBe('mother');
  controlMatching('[data-element="reading-pane"] [data-suggest="mother"]').fire('click');
  expect(controlOf('suggestion-person').value).toBe('mother');
  controlMatching('[data-element="reading-pane"] [data-person-row="mother"]').fire('click');
  expect(viewState.selectedId).toBe('mother');
  controlOf('reading-pane').click();
  expect(viewState.selectedId).toBe('mother');
});
