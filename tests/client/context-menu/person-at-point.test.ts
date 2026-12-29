import { expect, test } from 'vitest';
import { personAtPoint } from '#source/client/context-menu/person-at-point';
import { selectPerson } from '#source/client/panel/person-panel';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlMatching, controlOf } from '#tests/client/controls/fakes/controls-page';

function personAt(selector: string): string | null {
  return personAtPoint(elementAt(selector), 0, 0)?.id ?? null;
}

function elementAt(selector: string): Element | null {
  controlMatching(selector);
  return document.querySelector(selector);
}

test('finds the person of each part of the page', () => {
  openWholePage();
  expect(personAt('[data-element="world"] [data-id="father"] .avatar')).toBe('father');
  selectPerson('father');
  expect(personAt('[data-element="person-panel"] [data-go-to="grandfather"]')).toBe('grandfather');
  controlMatching('[data-element="menu"] [data-opens="birthdays"]').fire('click');
  expect(personAt('[data-element="birthdays-body"] [data-go-to-person="child"]')).toBe('child');
  openWholePage({ search: '?view=family' });
  expect(personAt('[data-element="reading-pane"] [data-focus="mother"]')).toBe('mother');
  expect(personAt('[data-element="reading-pane"] [data-person-row="child"]')).toBe('child');
});

test('finds no one outside the people', () => {
  openWholePage();
  expect(personAt('[data-element="zoom-in"]')).toBeNull();
  expect(personAtPoint(null, 0, 0)).toBeNull();
  expect(personAt('[data-element="tree-3d"] .tree-names')).toBeNull();
  controlOf('world').innerHTML = '<div data-id="stranger"></div>';
  expect(personAt('[data-element="world"] [data-id="stranger"]')).toBeNull();
});
