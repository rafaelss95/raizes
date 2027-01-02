import { expect, test } from 'vitest';
import { privateNameProblems } from '#source/checks/private-name-rules';
import { familyWith } from '#tests/support/linked-family';

const family = familyWith({ child: { name: 'Ana (Lago)' }, father: { name: 'Beto' } });

function problemsIn(text: string): ReadonlyArray<string> {
  return privateNameProblems([{ path: 'docs/boat.md', text }], family);
}

test('refuses the full name of someone in a public file, and does not repeat it', () =>
  expect(problemsIn('Ask Eva do Bosque about it.')).toStrictEqual([
    'docs/boat.md has the name of someone in the family; the repository is public',
  ]));

test('takes a first name alone, and a longer name that only starts the same', () => {
  expect(problemsIn('Ask Beto about it.')).toStrictEqual([]);
  expect(problemsIn('Ask Eva do Bosquete about it.')).toStrictEqual([]);
});

test('reads nothing without a family', () =>
  expect(privateNameProblems([{ path: 'a.md', text: 'Any' }], { people: [] })).toStrictEqual([]));
