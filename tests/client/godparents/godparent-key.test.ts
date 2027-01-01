import { expect, test } from 'vitest';
import { godparentKey } from '#source/client/godparents/godparent-key';

const BAPTISM = 'child';

test.each([
  ['Manoel de Souza', 'Manuel Sousa'],
  ['Joze Corrêa', 'José Correia'],
  ['Joanna Góes', 'Joana Góis'],
  ['Rosa Figueredo (widow)', 'Roza Figueiredo'],
])('gives "%s" and "%s" the same key', (one, other) =>
  expect(godparentKey({ baptismId: BAPTISM, name: one })).toBe(
    godparentKey({ baptismId: 'aunt', name: other }),
  ),
);

test.each(['Rosa', 'Rosa Pa[...]', 'Rosa Nar-', 'Rosa (widow)'])(
  'ties the incomplete name "%s" to its own baptism',
  (name) => expect(godparentKey({ baptismId: BAPTISM, name })).toMatch(/,child$/u),
);

test('ties a name that was only partly read to its own baptism', () =>
  expect(godparentKey({ baptismId: BAPTISM, isUnread: true, name: 'Rosa Serra' })).toBe(
    'rosa-serra,child',
  ));
