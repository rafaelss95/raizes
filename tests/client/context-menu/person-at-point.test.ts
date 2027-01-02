import { expect, test } from 'vitest';
import type { ElementLook } from '#tests/client/scenes/fakes/element-look';
import { personAtPoint } from '#source/client/context-menu/person-at-point';
import { chooseMenuItem } from '#source/client/controls/menu-items';
import { selectPerson } from '#source/client/panel/person-panel';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlLike, controlOf } from '#tests/client/controls/fakes/controls-page';

function personAt(look: ElementLook): string | null {
  return personAtPoint(elementAt(look), 0, 0)?.id ?? null;
}

function elementAt(look: ElementLook): Element {
  const element = controlLike(look);
  expect.assert(element instanceof Element);
  return element;
}

test('finds the person of each part of the page', () => {
  openWholePage();
  expect(personAt({ inside: { data: { id: 'father' }, inside: 'world' }, part: 'avatar' })).toBe(
    'father',
  );
  selectPerson('father');
  expect(personAt({ data: { goTo: 'grandfather' }, inside: 'person-panel' })).toBe('grandfather');
  chooseMenuItem('dates');
  expect(personAt({ data: { datePerson: 'child' }, inside: 'dates-body' })).toBe('child');
  openWholePage({ search: '?view=family' });
  expect(personAt({ data: { focus: 'mother' }, inside: 'reading-pane' })).toBe('mother');
  expect(personAt({ data: { personRow: 'child' }, inside: 'reading-pane' })).toBe('child');
});

test('finds no one outside the people', () => {
  openWholePage();
  expect(personAt({ data: { element: 'zoom-in' } })).toBeNull();
  expect(personAtPoint(null, 0, 0)).toBeNull();
  expect(personAt({ data: { element: 'tree-names' }, inside: 'tree-3d' })).toBeNull();
  controlOf('world').innerHTML = '<div data-id="stranger"></div>';
  expect(personAt({ data: { id: 'stranger' }, inside: 'world' })).toBeNull();
});
