import { beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { filmNames, nameTimes } from '#source/client/scenes/book-film/film-names';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';

function firstNames(changes: Partial<Person> = {}): ReadonlyArray<string> {
  setFamily(familyWithPerson('grandfather', changes));
  return filmNames('child').map(({ name }) => name.givenName);
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

test('goes from the oldest person to the youngest without repeating a name', () => {
  setFamily(sceneFamily);
  const names = filmNames('child').map(({ name }) => `${name.givenName} ${name.surname}`);
  expect(names).toStrictEqual([
    'Helena Lago',
    'Gil Lago Filho',
    'Clara do Bosque',
    'Beto Lago',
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

test('keeps each name at the time of its generation', () => {
  setFamily(sceneFamily);
  const times = filmNames('child').map(({ timeIndex }) => timeIndex);
  expect(times).toStrictEqual(times.toSorted((one, other) => one - other));
  expect(times.at(-1)).toBe(nameTimes.length - 1);
});
