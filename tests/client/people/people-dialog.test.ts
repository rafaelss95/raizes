import { afterEach, expect, test, vi } from 'vitest';
import { setPhotos } from '#source/client/photos/person-photos';
import { peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  markedControls,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { sceneFamily } from '#tests/support/scene-family';

const photoField = { data: { element: 'photo-file' }, inside: 'people-body' };
const PUBLISHED_HOST = 'tree.example.test';
const peopleList = { data: { element: 'people-body' } };

afterEach(() => {
  setPhotos([]);
});

function choose(name: string, value: string): void {
  press({ data: { element: `people-${name}-button` } });
  press({ data: { option: value }, inside: `people-${name}-list` });
}

function chooseOnly(name: string, value: string): void {
  press({ data: { element: `people-${name}-button` } });
  press({ inside: { data: { option: value } }, part: 'only' });
}

function listedIds(): ReadonlyArray<string> {
  return controlsLike({ data: { person: anyValue }, inside: peopleList }).flatMap(
    ({ dataset }) => dataset.person ?? [],
  );
}

test('opens everyone from the menu', () => {
  const { history } = openWholePage();
  controlLike({ data: { opens: 'people' } }).fire('click');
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
  expect(controlOf('people-branches-text').textContent).toBe('Lago');
  choose('lives', 'living');
  expect(history.address.search).toBe('?view=canopy&people=lago,deceased');
  expect(listedIds()).toContain('grandfather');
  expect(listedIds()).not.toContain('child');
  controlOf('people-clear').click();
  expect(history.address.search).toBe('?view=canopy&people');
  expect(listedIds()).toHaveLength(sceneFamily.people.length);
});

test('lists whoever uses the site first, and the others by letter', () => {
  openWholePage({ hostname: PUBLISHED_HOST, linkedPersonId: 'child', search: '?people' });
  const letters = controlsLike({ inside: 'people-body', tag: 'h3' }).map(
    ({ textContent }) => textContent,
  );
  expect(listedIds().at(0)).toBe('child');
  expect(letters).toStrictEqual(letters.toSorted());
});

test('floats the list of a filter over the window', () => {
  openWholePage({ search: '?view=canopy&people' });
  press({ data: { element: 'people-branches-button' } });
  const [popup] = markedControls('floating-popup', { data: { element: 'people-branches-list' } });
  expect(popup?.parent?.tag).toBe('body');
  expect(popup?.style.position).toBe('fixed');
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
  controlLike({ data: { person: 'aunt' }, inside: peopleList }).fire('click');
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
  choose('lives', 'deceased');
  expect(controlsLike(photoField)).toHaveLength(0);
  controlOf('people-clear').click();
  const field = controlLike(photoField);
  Object.assign(field, { files: [new File(['picture'], 'face.jpg', { type: 'image/jpeg' })] });
  field.fire('change');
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
  expect(controlsLike({ data: { element: 'people-missing-button' } })).toHaveLength(0);
  expect(controlsLike(photoField)).toHaveLength(0);
});

test('finds a name in its own list and keeps only that person', () => {
  openWholePage({ search: '?view=canopy&people' });
  const list = { data: { element: 'people-ids-list' } };
  press({ data: { element: 'people-ids-button' } });
  const field = controlOf('people-ids-search');
  field.value = 'eva';
  field.fire('input');
  const names = controlsLike({ data: { option: anyValue }, inside: list });
  expect(names.filter(({ hidden }) => !hidden)).toHaveLength(1);
  chooseOnly('ids', 'aunt');
  expect(listedIds()).toStrictEqual(['aunt']);
  expect(controlOf('people-ids-text').textContent).toContain('Eva');
  expect(controlOf('people-filters-badge').textContent).toBe('1');
  choose('ids', 'aunt');
  expect(listedIds()).toHaveLength(sceneFamily.people.length);
});

test('opens and closes the filters with one button', () => {
  openWholePage({ search: '?view=canopy&people' });
  const toggle = controlOf('people-filters-toggle');
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
});
