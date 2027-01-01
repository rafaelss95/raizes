import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { viewState } from '#source/client/app/view-state';
import { closeKinship } from '#source/client/kinship-dialog/kinship-dialog';
import { viewAsText } from '#source/client/texts/context-menu-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  fireOnWindow,
  pointAt,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement as PageElement } from '#tests/client/scenes/fakes/fake-element';
import { sceneFamily } from '#tests/support/scene-family';

const ACTION_COUNT = 6;
const CLOSING_IN_MILLISECONDS = 190;

function cardOf(id: string): FakeElement {
  return controlLike({ data: { id }, inside: 'world' });
}

function chosenAction(): string | undefined {
  return PageElement.focused?.dataset.action;
}

function openMenuOn(id: string): void {
  const card = cardOf(id);
  pointAt(card);
  card.fire('contextmenu', { button: 2, clientX: 50, clientY: 60 });
}

function pressMenuKey(key: string): void {
  controlOf('context-menu-list').fire('keydown', { key });
}

function shownActions(): ReadonlyArray<string> {
  return controlsLike({ data: { action: anyValue }, inside: 'context-menu-list' }).flatMap(
    ({ dataset, hidden }) => (hidden ? [] : (dataset.action ?? [])),
  );
}

test('opens on a person with what can be done with them', () => {
  openWholePage();
  openMenuOn('father');
  expect(controlOf('context-menu').hidden).toBe(false);
  expect(controlOf('context-menu-name').textContent).toBe('Beto Lago');
  expect(controlOf('context-menu-role').textContent).toBe('Pai');
  expect(controlOf('context-menu-list').textContent).toContain(viewAsText('Beto'));
  expect(shownActions()).toHaveLength(ACTION_COUNT);
  expect(PageElement.focused).toBe(controlOf('context-menu-list'));
});

test('leaves out what does not make sense for the start person', () => {
  openWholePage();
  openMenuOn('child');
  expect(shownActions()).toStrictEqual(['tree3D', 'link', 'suggest', 'person']);
});

test('moves between the actions with the keyboard', () => {
  openWholePage();
  openMenuOn('father');
  pressMenuKey('ArrowDown');
  expect(chosenAction()).toBe('tree3D');
  pressMenuKey('ArrowUp');
  expect(chosenAction()).toBe('person');
  pressMenuKey('ArrowUp');
  expect(chosenAction()).toBe('viewAs');
  pressMenuKey('Home');
  expect(chosenAction()).toBe('tree3D');
  pressMenuKey('End');
  pressMenuKey('a');
  expect(chosenAction()).toBe('person');
  pressMenuKey('ArrowDown');
  expect(chosenAction()).toBe('tree3D');
});

test.each(['Escape', 'Tab'])('closes with %s and returns the focus', (key) => {
  openWholePage();
  controlOf('zoom-in').focus();
  openMenuOn('father');
  pressMenuKey(key);
  pressMenuKey(key);
  expect(PageElement.focused).toBe(controlOf('zoom-in'));
  expect(controlOf('context-menu').hidden).toBe(false);
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('context-menu').hidden).toBe(true);
  pressMenuKey(key);
  expect(controlOf('context-menu').hidden).toBe(true);
});

test('closes at once outside the menu for who prefers less motion', () => {
  openWholePage({ isMotionReduced: true });
  openMenuOn('father');
  controlOf('context-menu-name').click();
  expect(controlOf('context-menu').hidden).toBe(false);
  controlOf('context-menu').click();
  expect(controlOf('context-menu').hidden).toBe(true);
});

test('runs the chosen action and closes', () => {
  openWholePage();
  openMenuOn('father');
  controlLike({ data: { action: 'viewAs' }, inside: 'context-menu-list' }).fire('click');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(viewState.rootId).toBe('father');
  expect(controlOf('context-menu').hidden).toBe(true);
});

test('closes when the window changes its size', () => {
  openWholePage();
  openMenuOn('father');
  fireOnWindow('resize');
  expect(controlOf('context-menu').hidden).toBe(true);
});

test('stays open when it opens again while it closes', () => {
  openWholePage();
  openMenuOn('father');
  pressMenuKey('Escape');
  openMenuOn('mother');
  vi.advanceTimersByTime(CLOSING_IN_MILLISECONDS);
  expect(controlOf('context-menu').hidden).toBe(false);
  expect(controlOf('context-menu').classList.contains('leaving')).toBe(false);
});

test('answers its keys before the page behind it', () => {
  openWholePage();
  const onKeyDown = vi.fn<() => void>();
  document.addEventListener('keydown', onKeyDown, true);
  openMenuOn('father');
  pressMenuKey('ArrowDown');
  expect(onKeyDown).not.toHaveBeenCalled();
});

test('returns the focus to the page before an action opens a dialog', () => {
  openWholePage();
  controlOf('zoom-in').focus();
  openMenuOn('father');
  pressMenuKey('ArrowDown');
  controlLike({ data: { action: 'kinship' }, inside: 'context-menu-list' }).fire('click');
  expect(PageElement.focused).toBe(controlOf('kinship-modal'));
  closeKinship();
  expect(PageElement.focused).toBe(controlOf('zoom-in'));
});

test.each([
  ['father', ['familySheet', 'descendants', 'dossier', 'link']],
  ['child', ['familySheet', 'dossier', 'link']],
])('gathers in the sheet of %s what can be taken from it', (id, actions) => {
  openWholePage({ search: `?person=${id}` });
  controlOf('more-from-panel').click();
  expect(controlOf('context-menu').hidden).toBe(false);
  expect(shownActions()).toStrictEqual(actions);
});

test('offers no dossier to a guest', () => {
  openWholePage({ family: { ...sceneFamily, isGuest: true }, search: '?person=father' });
  controlOf('more-from-panel').click();
  expect(shownActions()).not.toContain('dossier');
});
