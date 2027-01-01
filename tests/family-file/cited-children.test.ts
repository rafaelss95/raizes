import { expect, test } from 'vitest';
import type { CitedPerson } from '#source/client/family/document-record';
import { DocumentRole } from '#source/client/family/document-record';
import { childrenDiscoveries } from '#source/family-file/cited-children';
import { citedPerson } from '#tests/support/recorded-document';
import {
  householdHead,
  householdList,
  householdOf,
  householdWife,
} from '#tests/support/recorded-household';

function child(id: string, name: string): CitedPerson {
  return citedPerson(id, { name, of: '1', role: DocumentRole.CHILD });
}

const parents = [householdHead(), householdWife()];

test('counts each child once, by the names in the documents and in the tree', () => {
  const baptismPeople = [
    citedPerson('9', { name: 'Davi Lago', role: DocumentRole.BAPTIZED }),
    { ...householdHead(), of: '9', role: DocumentRole.FATHER },
    { ...householdWife(), of: '9', role: DocumentRole.MOTHER },
  ];
  const documents = [
    householdList('1800', [
      ...parents,
      child('3', 'Roza'),
      child('4', 'Rosa'),
      child('5', 'Bruno'),
    ]),
    householdList('1802', [...parents, child('3', 'Rosa')]),
    householdList('1804', baptismPeople),
    householdList('1950', [...parents, child('3', 'Elisa')]),
  ];
  expect(childrenDiscoveries(householdOf(documents))).toMatchObject([
    {
      documentIds: ['list-1800', 'list-1802', 'list-1804'],
      personIds: ['head', 'wife'],
      text: 'Os documentos de 1800, 1802 e 1804 citam pelo nome Bruno, Davi, Roza e outra Roza.',
      title: 'Abel Lago e Alba Vale, 4 filhos',
    },
  ]);
});

test('counts by the tree when no document cites the children', () =>
  expect(childrenDiscoveries(householdOf([]))).toMatchObject([
    { documentIds: [], text: '', title: 'Abel Lago e Alba Vale, 1 filho' },
  ]));
