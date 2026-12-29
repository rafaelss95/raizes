import { expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { controlsCopy } from '#source/client/texts/controls-texts';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  fireOnWindow,
  pageRoot,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const ENTER_COUNT = 2;
const TYPING_PAUSE_IN_MILLISECONDS = 250;

function foundPeople(): ReadonlyArray<FakeElement> {
  return controlsMatching('[data-element="search-results"] .search-result');
}

async function typeSearch(text: string): Promise<void> {
  controlOf('search').value = text;
  controlOf('search').fire('input');
  await passTime(TYPING_PAUSE_IN_MILLISECONDS);
}

test('lists people while typing and opens the chosen one', async () => {
  const { openPerson } = startSampleControls();
  await typeSearch('lago');
  expect(controlOf('search-results').hidden).toBe(false);
  expect(controlOf('search-clear').hidden).toBe(false);
  expect(viewState.query).toBe('lago');
  const [first, second] = foundPeople();
  expect(first?.classList.contains('best-result')).toBe(true);
  expect(second?.classList.contains('best-result')).toBe(false);
  second?.fire('click');
  expect(openPerson).toHaveBeenCalledOnce();
  expect(viewState.query).toBe('');
  expect(controlOf('search-results').hidden).toBe(true);
});

test('says when nobody is found and hides an empty search', async () => {
  startSampleControls();
  await typeSearch('nobody');
  expect(foundPeople().map(({ textContent }) => textContent)).toStrictEqual([
    controlsCopy.emptySearch,
  ]);
  await typeSearch('');
  expect(controlOf('search-results').hidden).toBe(true);
  expect(controlOf('search-clear').hidden).toBe(true);
});

test('opens the best result with Enter', () => {
  const { openPerson, runSearch } = startSampleControls();
  const field = controlOf('search');
  field.fire('keydown', { key: 'Enter' });
  expect(openPerson).not.toHaveBeenCalled();
  field.value = 'eva';
  field.fire('keydown', { key: 'Enter' });
  expect(runSearch).toHaveBeenCalledTimes(ENTER_COUNT);
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  expect(field.blur).toHaveBeenCalledOnce();
});

test('clears the search and the selected person', async () => {
  const { render } = startSampleControls();
  await typeSearch('eva');
  viewState.selectedId = 'aunt';
  controlOf('search-clear').click();
  expect(viewState).toMatchObject({ query: '', selectedId: null });
  expect(render).toHaveBeenCalledWith(false);
  expect(FakeElement.focused).toBe(controlOf('search'));
});

test('hides the results with Escape or a press outside', async () => {
  startSampleControls();
  await typeSearch('eva');
  controlOf('search').fire('pointerdown');
  controlOf('search-results').fire('pointerdown');
  controlOf('search').fire('keydown', { key: 'a' });
  expect(controlOf('search-results').hidden).toBe(false);
  controlOf('search').fire('keydown', { key: 'Escape' });
  expect(controlOf('search-results').hidden).toBe(true);
  await typeSearch('eva');
  controlOf('world').fire('pointerdown');
  expect(controlOf('search-results').hidden).toBe(true);
});

test('opens and closes the search field on a phone', () => {
  startSampleControls({ isPhone: true });
  const toggle = controlOf('search-toggle');
  const field = controlOf('search');
  const { classList } = controlOf('header-search');
  toggle.click();
  expect(classList.contains('open')).toBe(true);
  expect(FakeElement.focused).toBe(field);
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  toggle.click();
  controlOf('world').fire('pointerdown');
  expect(classList.contains('open')).toBe(false);
  toggle.click();
  field.fire('keydown', { key: 'Escape' });
  expect(classList.contains('open')).toBe(false);
  toggle.click();
  field.value = 'eva';
  field.fire('keydown', { key: 'Enter' });
  expect(classList.contains('open')).toBe(false);
});

test('publishes where the header ends', () => {
  startSampleControls();
  expect(pageRoot().style['--header-bottom']).toBe('0px');
  Object.assign(controlMatching('header'), { bounds: { bottom: 63.6 } });
  fireOnWindow('resize');
  expect(pageRoot().style['--header-bottom']).toBe('64px');
});

test('does not open the results after Escape', async () => {
  startSampleControls();
  controlOf('search').value = 'lago';
  controlOf('search').fire('input');
  controlOf('search').fire('keydown', { key: 'Escape' });
  await passTime(TYPING_PAUSE_IN_MILLISECONDS);
  expect(controlOf('search-results').hidden).toBe(true);
  expect(controlOf('search-clear').hidden).toBe(false);
});
