import { expect, test } from 'vitest';
import type { ControlElement } from '#tests/client/controls/fakes/control-element';
import { openedWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { controlsCopy } from '#source/client/texts/controls-texts';
import {
  controlOf,
  controlsLike,
  fireOnWindow,
  pageRoot,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { sampleFamily } from '#tests/support/sample-family';

function chosenId(): string | undefined {
  return foundPeople().find((result) => result.getAttribute('aria-selected') === 'true')?.dataset
    .result;
}

function field(): ControlElement {
  return controlOf('search');
}

function foundPeople(): ReadonlyArray<FakeElement> {
  return controlsLike({ data: { result: anyValue }, inside: 'search-results' });
}

function typeSearch(text: string): void {
  field().value = text;
  field().fire('input');
}

test.each(['search-button', 'search-trigger'])('opens with everyone listed from %s', (name) => {
  startSampleControls();
  controlOf(name).click();
  expect(controlOf('search-modal').hidden).toBe(false);
  expect(openWindows().has(WindowName.SEARCH)).toBe(true);
  expect(FakeElement.focused).toBe(field());
  expect(foundPeople()).toHaveLength(sampleFamily.people.length);
  expect(controlOf('search-clear').hidden).toBe(true);
});

test('lists people while typing and opens the pressed one', () => {
  const { openPerson } = startSampleControls();
  controlOf('search-trigger').click();
  typeSearch('lago');
  expect(controlOf('search-clear').hidden).toBe(false);
  const [first, second] = foundPeople();
  expect(chosenId()).toBe(first?.dataset.result);
  second?.fire('click');
  expect(openPerson).toHaveBeenCalledExactlyOnceWith(second?.dataset.result);
  expect(controlOf('search-modal').hidden).toBe(true);
});

test('says when nobody is found and opens no one', () => {
  const { openPerson } = startSampleControls();
  controlOf('search-trigger').click();
  typeSearch('nobody');
  expect(foundPeople()).toHaveLength(0);
  expect(controlOf('search-results').innerHTML).toContain(controlsCopy.emptySearch);
  for (const key of ['ArrowDown', 'ArrowUp', 'Enter']) {
    field().fire('keydown', { key });
  }
  controlOf('search-results').fire('click');
  expect(openPerson).not.toHaveBeenCalled();
  controlOf('search-clear').click();
  expect(foundPeople()).toHaveLength(sampleFamily.people.length);
});

test('chooses with the arrows and opens with Enter', () => {
  const { openPerson } = startSampleControls();
  controlOf('search-trigger').click();
  const ids = foundPeople().map(({ dataset }) => dataset.result);
  field().fire('keydown', { key: 'ArrowDown' });
  expect(chosenId()).toBe(ids.at(1));
  field().fire('keydown', { key: 'ArrowUp' });
  field().fire('keydown', { key: 'ArrowUp' });
  expect(chosenId()).toBe(ids.at(-1));
  expect(field().getAttribute('aria-activedescendant')).toBe(
    `search-result-${String(ids.length - 1)}`,
  );
  field().fire('keydown', { key: 'Enter' });
  expect(openPerson).toHaveBeenCalledExactlyOnceWith(ids.at(-1));
});

test('starts again empty and closes with Escape or its button', () => {
  startSampleControls();
  controlOf('search-trigger').click();
  typeSearch('lago');
  controlOf('search-close').click();
  expect(controlOf('search-modal').hidden).toBe(true);
  controlOf('search-trigger').click();
  expect(field().value).toBe('');
  typeSearch('lago');
  controlOf('search-trigger').click();
  expect(field().value).toBe('lago');
  controlOf('world').fire('keydown', { key: 'Escape' });
  expect(controlOf('search-modal').hidden).toBe(true);
});

test.each([
  { event: { ctrlKey: true, key: 'k' }, isOpen: true },
  { event: { key: 'K', metaKey: true }, isOpen: true },
  { event: { key: '/' }, isOpen: true },
  { event: { key: 'k' }, isOpen: false },
])('answers the shortcut $event', ({ event, isOpen }) => {
  startSampleControls();
  controlOf('world').fire('keydown', event);
  expect(controlOf('search-modal').hidden).toBe(!isOpen);
});

test('leaves the shortcut alone in a field or under another window', () => {
  startSampleControls();
  field().fire('keydown', { key: '/' });
  openedWindow(WindowName.ARCHIVE);
  controlOf('world').fire('keydown', { ctrlKey: true, key: 'k' });
  expect(controlOf('search-modal').hidden).toBe(true);
});

test('publishes where the header ends', () => {
  startSampleControls();
  expect(pageRoot().style['--header-bottom']).toBe('0px');
  Object.assign(controlOf('page-header'), { bounds: { bottom: 63.6 } });
  fireOnWindow('resize');
  expect(pageRoot().style['--header-bottom']).toBe('64px');
});
