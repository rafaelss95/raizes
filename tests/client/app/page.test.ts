import { expect, test, vi } from 'vitest';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

const ENTRY_COUNT = 3;
const FRAME_IN_MILLISECONDS = 16;
const OPENING_END_IN_MILLISECONDS = 2000;
const PUBLISHED_HOST = 'tree.example.test';

test('draws the tree of the start person', () => {
  const { history } = openWholePage();
  expect(personIdsIn('[data-element="world"] .card')).toContain('grandfather');
  expect(history.address.search).toBe('?view=canopy');
  expect(history.pushState).not.toHaveBeenCalled();
  expect(controlOf('person-panel').hidden).toBe(true);
});

test('opens on the person and the filters of the address', () => {
  const search = '?view=canopy&person=aunt&reach=complete&branches=bosque&legend=family';
  const { history } = openWholePage({ search });
  expect(viewState).toMatchObject({
    branches: ['bosque'],
    legendFilter: 'family',
    reach: Reach.COMPLETE,
    selectedId: 'aunt',
  });
  expect(controlOf('person-panel').textContent).toContain('Eva do Bosque');
  const legendFilter = controlMatching('.legend-filter[data-filter="family"]');
  expect(legendFilter.getAttribute('aria-pressed')).toBe('true');
  expect(controlOf('filters-badge').hidden).toBe(false);
  expect(controlOf('filters-badge').textContent).toBe('3');
  expect(history.address.search).toBe(search);
  expect(history).toHaveLength(1);
});

test('counts the filters of an address without a person', () => {
  openWholePage({ search: '?view=canopy&reach=complete&branches=bosque' });
  expect(controlOf('filters-badge').hidden).toBe(false);
  expect(controlOf('filters-badge').textContent).toBe('2');
});

test('opens the details of a person in the family view again', () => {
  const search = '?view=family&person=aunt&details=open';
  const { history } = openWholePage({ search });
  expect(viewState).toMatchObject({ focusedId: 'aunt', selectedId: 'aunt' });
  expect(controlOf('person-panel').hidden).toBe(false);
  expect(history.address.search).toBe(search);
  controlOf('close-panel').click();
  expect(history.address.search).toBe('?view=family&person=aunt');
});

test('asks a new visitor of the published site who they are', () => {
  openWholePage({ hostname: PUBLISHED_HOST });
  expect(controlOf('start-modal').hidden).toBe(false);
  expect(currentViewerId()).toBeNull();
});

test('tells the story of the family on the first visit', () => {
  openWholePage({ stored: {} });
  expect(controlOf('opening').hidden).toBe(false);
  expect(controlOf('hint').classList.contains('visible')).toBe(false);
  controlOf('opening-skip').click();
  vi.advanceTimersByTime(OPENING_END_IN_MILLISECONDS);
  expect(storedText(StorageKey.OPENING)).not.toBeNull();
});

test('follows the back button to the person and the view before', () => {
  const { history } = openWholePage();
  controlMatching('[data-element="views"] [data-view="family"]').fire('click');
  expect(viewState.view).toBe(ViewId.FAMILY);
  controlMatching('[data-element="reading-pane"] [data-focus="father"]').fire('click');
  expect(history.address.search).toBe('?view=family&person=father');
  controlMatching('[data-element="reading-pane"] [data-focus="grandfather"]').fire('click');
  expect(history.address.search).toBe('?view=family&person=grandfather');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewState.focusedId).toBe('father');
  history.go(-1);
  vi.advanceTimersByTime(FRAME_IN_MILLISECONDS);
  expect(viewState.focusedId).toBe('child');
  expect(history).toHaveLength(ENTRY_COUNT);
});

test('refuses a page without its family', () => {
  const family = structuredClone(sceneFamily);
  Reflect.deleteProperty(family, 'documents');
  expect(() => openWholePage({ family })).toThrow(UnreadableFamilyError);
  expect(controlsMatching('[data-element="world"] .card')).toHaveLength(0);
});
