import { afterEach, expect, test, vi } from 'vitest';
import { setPhotos } from '#source/client/photos/person-photos';
import { peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlMatching,
  controlOf,
  controlsMatching,
} from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

const PUBLISHED_HOST = 'tree.example.test';
const LIST = '[data-element="people-body"]';

afterEach(() => {
  setPhotos([]);
});

function choose(name: string, value: string): void {
  const select = controlOf(`people-${name}`);
  select.value = value;
  select.fire('change');
}

function listedIds(): ReadonlyArray<string> {
  return controlsMatching(`${LIST} [data-person]`).flatMap(({ dataset }) => dataset.person ?? []);
}

test('opens everyone from the menu', () => {
  const { history } = openWholePage();
  controlMatching('[data-opens="people"]').fire('click');
  expect(controlOf('people-modal').hidden).toBe(false);
  expect(listedIds()).toHaveLength(sceneFamily.people.length);
  expect(controlOf('people-count').textContent).toBe(
    `${String(sceneFamily.people.length)} pessoas`,
  );
  expect(controlOf('people-clear').hidden).toBe(true);
  expect(history.address.search).toContain('people');
});

test('keeps the filters in the address and clears them all', () => {
  const { history } = openWholePage({ search: '?view=canopy&people=lago' });
  expect(controlOf('people-branch').value).toBe('lago');
  choose('life', 'deceased');
  expect(history.address.search).toBe('?view=canopy&people=lago,deceased');
  expect(listedIds()).toContain('grandfather');
  expect(listedIds()).not.toContain('child');
  controlOf('people-clear').click();
  expect(history.address.search).toBe('?view=canopy&people');
  expect(listedIds()).toHaveLength(sceneFamily.people.length);
});

test('floats the list of a filter over the window', () => {
  openWholePage({ search: '?view=canopy&people' });
  controlMatching('[data-element="people-filters"] .select-button').fire('click');
  const popup = controlMatching('.select-popup.floating-popup');
  expect(popup.parent?.tag).toBe('body');
  expect(popup.style.position).toBe('fixed');
});

test('searches a name and says when no one is left', () => {
  openWholePage({ search: '?view=canopy&people' });
  const field = controlOf('people-search');
  field.value = 'eva do bosque';
  field.fire('input');
  expect(listedIds()).toStrictEqual(['aunt']);
  field.value = 'nobody here';
  field.fire('input');
  expect(listedIds()).toStrictEqual([]);
  expect(controlOf('people-body').textContent).toContain(peopleTexts.empty);
});

test('opens the details of the person pressed', () => {
  const { history } = openWholePage({ search: '?view=canopy&people' });
  controlMatching(`${LIST} [data-person="aunt"]`).fire('click');
  vi.runOnlyPendingTimers();
  expect(controlOf('people-modal').hidden).toBe(true);
  expect(controlOf('person-panel').textContent).toContain('Eva do Bosque');
  expect(history.address.search).toContain('person=aunt');
});

test('invites who is linked and has no photo, only in the whole list', () => {
  openWholePage({
    hostname: PUBLISHED_HOST,
    linkedPersonId: 'child',
    search: '?view=canopy&people',
  });
  expect(controlOf('people-body').textContent).toContain(photoTexts.inviteTitle);
  choose('life', 'living');
  expect(controlsMatching('[data-photo-of]')).toHaveLength(0);
  controlOf('people-clear').click();
  controlMatching('[data-photo-of]').fire('click');
  vi.runOnlyPendingTimers();
  expect(controlOf('photo-modal').hidden).toBe(false);
});

test('gives a guest the list without what is missing and without an invitation', () => {
  openWholePage({
    family: { ...sceneFamily, isGuest: true },
    hostname: PUBLISHED_HOST,
    linkedPersonId: 'child',
    search: '?view=canopy&people',
  });
  expect(listedIds()).toHaveLength(sceneFamily.people.length);
  expect(controlsMatching('[data-element="people-missing"]')).toHaveLength(0);
  expect(controlsMatching('[data-photo-of]')).toHaveLength(0);
});
