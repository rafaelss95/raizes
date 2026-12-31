import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { expect, test } from 'vitest';
import { DocumentFactKind, DocumentRole } from '#source/client/family/document-record';
import { easterOf, feastDiscoveries } from '#source/family-file/feast-names';
import { citedPerson } from '#tests/support/recorded-document';
import { householdList, householdOf } from '#tests/support/recorded-household';
import { storedPerson } from '#tests/support/stored-family';

test.each([
  '1818-03-22',
  '1892-04-17',
  '1943-04-25',
  '1954-04-18',
  '1981-04-19',
  '2000-04-23',
  '2024-03-31',
])('finds the Easter of %s', (day) => {
  const [year = ''] = day.split('-');
  expect(easterOf(numberFrom(year))).toStrictEqual(new Date(day));
});

test('tells the names that match the feast of the birth', () => {
  const birth = '26/05/1892, Porto';
  const people = [
    storedPerson('one', { birth, isDeceased: true, name: 'Abel da Hora' }),
    storedPerson('two', { birth, isDeceased: true, name: 'Abel da Ascenção' }),
    storedPerson('three', { birth, isDeceased: true, name: 'Abel do Natal' }),
    storedPerson('four', { birth: '25/12/1950', name: 'Davi do Natal' }),
    storedPerson('five', { birth: 'Por volta de 1900', isDeceased: true, name: 'Caio dos Reis' }),
  ];
  const baptized = citedPerson('1', { match: { personId: 'one' }, role: DocumentRole.BAPTIZED });
  const facts = [{ kind: DocumentFactKind.BIRTH, of: '1', places: [] }];
  const baptism = { ...householdList('1893', []), record: { facts, people: [baptized] } };
  const found = feastDiscoveries(householdOf([baptism], { people }));
  expect(found).toMatchObject([
    {
      documentIds: ['list-1893'],
      personIds: ['one', 'two'],
      title: 'Abel da Hora e Abel da Ascenção',
    },
  ]);
  expect(found.at(0)?.text.startsWith('Nasceram em 26/05/1892, Quinta-feira da Ascensão')).toBe(
    true,
  );
});

test('tells one name on a day with a fixed feast', () => {
  const people = [
    storedPerson('one', { birth: '25/12/1880', isDeceased: true, name: 'Davi do Natal' }),
  ];
  expect(feastDiscoveries(householdOf([], { people }))).toMatchObject([
    { personIds: ['one'], text: 'Nasceu em 25/12/1880, dia de Natal. O nome deve vir daí.' },
  ]);
});
