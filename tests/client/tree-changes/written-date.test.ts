import { expect, test } from 'vitest';
import { writtenDateOrNull } from '#source/client/tree-changes/written-date';

const TODAY = new Date('2026-03-04T12:00:00');

test.each([
  ['5/3/1950', { card: '05/03/1950', text: '05/03/1950' }],
  ['1950', { card: '1950', text: '1950' }],
  ['03/1950', { card: '1950', text: 'março/1950' }],
  ['Março de 1950', { card: '1950', text: 'março/1950' }],
  ['por volta de 1950', { card: '~1950', text: 'Por volta de 1950' }],
  ['~1950', { card: '~1950', text: 'Por volta de 1950' }],
  ['antes de 05/03/1950', { card: '', text: 'Antes de 05/03/1950' }],
  ['05/03', { card: '05/03', text: 'Aniversário em 05/03' }],
  ['Aniversário em 29/02', { card: '29/02', text: 'Aniversário em 29/02' }],
])('reads %s', (text, date) => {
  expect(writtenDateOrNull(text, TODAY)).toStrictEqual(date);
});

test.each([
  '31/02/1950',
  '05/13/1950',
  '05/03/2026',
  '2027',
  '13/1950',
  '04/2026',
  'someday',
  'por volta de ontem',
  'antes de ontem',
  '31/04',
  'aniversário em maio',
])('refuses %s', (text) => {
  expect(writtenDateOrNull(text, TODAY)).toBeNull();
});
