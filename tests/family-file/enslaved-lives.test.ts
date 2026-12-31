import { expect, test } from 'vitest';
import { DocumentRole } from '#source/client/family/document-record';
import { lifeDiscoveries } from '#source/family-file/enslaved-lives';
import { citedPerson } from '#tests/support/recorded-document';
import { householdHead, householdList, householdOf } from '#tests/support/recorded-household';

function listWith(
  year: string,
  ownerId: string,
  name: string,
  age: string,
): ReturnType<typeof householdList> {
  return householdList(year, [
    householdHead('1', ownerId),
    citedPerson('2', { age, name, of: '1', role: DocumentRole.ENSLAVED }),
  ]);
}

test('follows a person from the house of a father to the house of a child', () => {
  const lists = [
    listWith('1820', 'head', 'Rosa crioula', '1 anos'),
    listWith('1825', 'head', 'Rosa', '6 anos'),
    listWith('1836', 'heir', 'Roza criola', '18 anos'),
  ];
  expect(lifeDiscoveries(householdOf(lists))).toMatchObject([
    {
      documentIds: ['list-1820', 'list-1825', 'list-1836'],
      label: 'Uma vida em 3 documentos',
      personIds: ['head', 'heir'],
      text: 'Tinha 1 ano em 1820, na casa de Abel Lago. Aparece lá também em 1825. Em 1836, com 18 anos, está na casa de Bruno Lago, filho de Abel Lago.',
      title: 'Rosa',
    },
  ]);
});

test.each([
  { age: '30 anos', name: 'Rosa crioula' },
  { age: '17 anos', name: 'Rosa africana' },
  { age: '17 anos', name: 'Rita crioula' },
])('does not join $name of $age to someone else', ({ age, name }) => {
  const lists = [
    listWith('1820', 'head', 'Rosa crioula', '1 anos'),
    listWith('1836', 'heir', name, age),
  ];
  expect(lifeDiscoveries(householdOf(lists))).toStrictEqual([]);
});
