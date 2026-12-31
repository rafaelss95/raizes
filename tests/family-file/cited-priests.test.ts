import { expect, test } from 'vitest';
import { DocumentRole, MatterKind } from '#source/client/family/document-record';
import { priestDiscoveries } from '#source/family-file/cited-priests';
import { citedPerson } from '#tests/support/recorded-document';
import {
  householdHead,
  householdList,
  householdOf,
  householdWife,
} from '#tests/support/recorded-household';

test('finds a priest who was a child of the family', () => {
  const people = [
    citedPerson('3', { name: 'Caio Lago', role: DocumentRole.SUBJECT }),
    { ...householdHead(), of: '3', role: DocumentRole.FATHER },
    { ...householdWife(), of: '3', role: DocumentRole.MOTHER },
  ];
  const process = householdList('1683', people);
  const matters = [{ kind: MatterKind.PRIESTHOOD, text: 'He had to prove it.' }];
  const documents = [
    { ...process, record: { facts: [], matters, people } },
    householdList('1690', [citedPerson('1', { name: 'Cayo Lago', occupation: 'padre' })]),
  ];
  expect(priestDiscoveries(householdOf(documents))).toMatchObject([
    {
      documentIds: ['list-1683'],
      label: 'Padre, Porto, 1683',
      text: 'Era filho de Abel Lago e Alba Vale. He had to prove it.',
      title: 'Caio Lago',
    },
  ]);
});

test('finds a vicar who lived with a sibling, and leaves out the other priests', () => {
  const vicar = citedPerson('1', { name: 'Caio Lago', occupation: 'Vigr.o' });
  const sibling = { ...householdHead('2', 'wife'), of: '1', role: DocumentRole.SIBLING };
  const documents = [
    householdList('1800', [vicar, sibling]),
    householdList('1802', [vicar, sibling]),
    householdList('1804', [citedPerson('1', { name: 'Elias Serra', occupation: 'padre' })]),
  ];
  expect(priestDiscoveries(householdOf(documents))).toMatchObject([
    {
      label: 'Vigário, Porto, 1800 e 1802',
      personIds: ['wife'],
      text: 'Era irmão de Alba Vale, que morava na casa dele em 1800 e 1802.',
    },
  ]);
});
