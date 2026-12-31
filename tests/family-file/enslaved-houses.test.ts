import { expect, test } from 'vitest';
import type { CitedPerson } from '#source/client/family/document-record';
import { DocumentRole, MatterKind, UnreadField } from '#source/client/family/document-record';
import { houseDiscoveries, yearsSpan } from '#source/family-file/enslaved-houses';
import { citedPerson } from '#tests/support/recorded-document';
import {
  householdHead,
  householdList,
  householdOf,
  householdWife,
} from '#tests/support/recorded-household';

function enslaved(id: string, changes: Partial<CitedPerson>): CitedPerson {
  return citedPerson(id, { of: '1', role: DocumentRole.ENSLAVED, ...changes });
}

test('tells who was enslaved in a house by birthplace and age', () => {
  const people = [
    householdHead(),
    householdWife(),
    enslaved('3', { age: '3 mezes', name: 'Rosa crioula' }),
    enslaved('4', { age: '40 anos', name: 'Paulo de naçaõ' }),
    enslaved('5', { age: '40 anos', name: 'Rita Angolla' }),
    enslaved('6', { age: '9 anos', birthplace: { name: 'desta', placeId: 'porto' }, name: 'Rosa' }),
    enslaved('7', { name: 'Bangela', unread: [UnreadField.NAME] }),
    enslaved('8', { age: '1 anos', name: 'Davi preto' }),
  ];
  const list = householdList('1820', people);
  expect(houseDiscoveries(householdOf([list]))).toMatchObject([
    {
      account:
        'Em 1820 aparecem 6 pessoas. Vieram da África Paulo e Rita, de 40 anos, e uma pessoa com o nome difícil de ler. Nasceram no Brasil Rosa, de 9 anos, e outra Rosa, de 3 meses. O papel não diz onde nasceu Davi, de 1 ano.',
      documentIds: ['list-1820'],
      label: 'Porto, 1820',
      personIds: ['head', 'wife'],
      text: '6 pessoas em 1820',
      title: 'Abel Lago e Alba Vale',
    },
  ]);
});

test('joins the lists of one house, and leaves out a house of another family', () => {
  const lists = [
    householdList('1830', [
      householdHead('1', 'wife'),
      enslaved('2', { name: 'Davi' }),
      citedPerson('3', { role: DocumentRole.HEAD }),
      enslaved('4', { name: 'Rita', of: '3' }),
    ]),
    householdList('1820', [householdHead(), householdWife(), enslaved('3', { name: 'Rosa' })]),
  ];
  expect(houseDiscoveries(householdOf(lists))).toMatchObject([
    {
      account: 'Em 1820, o nome escrito é Rosa.\nEm 1830, o nome escrito é Davi.',
      label: 'Porto, 1820 e 1830',
      text: 'Uma pessoa em 1820 e 1 em 1830',
    },
  ]);
});

test('tells what a document says of slavery without a list of names', () => {
  const list = householdList('1820', []);
  const doubtful = { isProbable: true, personId: 'head', reason: 'The same name' };
  const people = [
    citedPerson('1', { match: doubtful }),
    citedPerson('2', { match: { personId: 'wife' } }),
  ];
  const matters = [{ kind: MatterKind.SLAVERY, text: 'Abel Lago left them free.' }];
  const document = { ...list, record: { facts: [], matters, people } };
  expect(houseDiscoveries(householdOf([document]))).toMatchObject([
    {
      account: 'Abel Lago left them free.',
      personIds: ['head'],
      text: '',
      warning: 'The same name',
    },
  ]);
});

test('puts a remark only in the house that it names', () => {
  const people = [
    householdHead(),
    enslaved('2', { name: 'Rosa' }),
    householdHead('3', 'heir'),
    enslaved('4', { name: 'Davi', of: '3' }),
  ];
  const matters = [{ kind: MatterKind.SLAVERY, text: 'A remark about Bruno Lago.' }];
  const document = { ...householdList('1820', []), record: { facts: [], matters, people } };
  const accounts = houseDiscoveries(householdOf([document])).map(({ account }) => account);
  expect(new Set(accounts)).toStrictEqual(
    new Set([
      'Em 1820, o nome escrito é Davi. A remark about Bruno Lago.',
      'Em 1820, o nome escrito é Rosa.',
    ]),
  );
});

test('writes one, two, or more years', () => {
  expect(
    [['1800'], ['1800', '1802'], ['1800', '1802', '1804']].map((years) => yearsSpan(years)),
  ).toStrictEqual(['1800', '1800 e 1802', '1800 a 1804']);
});
