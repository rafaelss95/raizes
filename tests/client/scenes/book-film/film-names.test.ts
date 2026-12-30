import { beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

function firstNames(changes: Partial<Person> = {}): ReadonlyArray<string> {
  setFamily(familyWithPerson('grandfather', changes));
  return filmNames('child').map(({ givenName }) => givenName);
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

test('goes from the oldest person to the youngest without repeating a name', () => {
  setFamily(sceneFamily);
  const names = filmNames('child').map(({ givenName, surname }) => `${givenName} ${surname}`);
  expect(names).toStrictEqual([
    'Gil Lago Filho',
    'Helena Lago',
    'Beto Lago',
    'Clara do Bosque',
    'Ana Clara Lago',
  ]);
  expect(new Set(names).size).toBe(names.length);
});

test('leaves out who has no confirmed name', () => {
  expect(firstNames({ isPlaceholder: true, name: 'Unknown' })).not.toContain('Unknown');
});

test.each([
  { name: 'Maximiliano Augusto Vale', shown: 'Maximiliano' },
  { name: 'Gil Unlisted', shown: 'Gil' },
  { name: 'Gil', shown: 'Gil' },
])('shortens $name to fit the page', ({ name, shown }) => {
  expect(firstNames({ name })).toContain(shown);
});
