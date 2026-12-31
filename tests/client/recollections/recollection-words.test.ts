import { beforeEach, expect, test } from 'vitest';
import type { Recollection } from '#source/client/recollections/recollections';
import { setFamily } from '#source/client/family/family-store';
import { answerChoices } from '#source/client/recollections/answer-choices';
import { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { questionFor, subjectFor } from '#source/client/recollections/recollection-words';
import { decadeText } from '#source/client/texts/recollection-texts';
import { recollectionFamily } from '#tests/support/recollection-family';

beforeEach(() => {
  setFamily(recollectionFamily());
});

function about(kind: RecollectionKind, ...people: ReadonlyArray<string>): Recollection {
  return { distance: 1, id: kind, isAncestor: true, kind, people };
}

test('names a relative the way the person calls them', () => {
  const parents = about(RecollectionKind.PARENTS, 'grandfather');
  expect(questionFor('viewer', parents)).toBe('Como se chamavam os pais do seu avô Davi?');
  expect(questionFor('mother', parents)).toBe('Como se chamavam os pais do seu sogro Davi?');
  const birth = about(RecollectionKind.BIRTH, 'grandmother');
  expect(questionFor('viewer', birth)).toBe('Em que ano sua avó Eva nasceu?');
});

test('asks about the couple with the man first', () => {
  const wedding = about(RecollectionKind.WEDDING, 'grandmother', 'grandfather');
  expect(questionFor('viewer', wedding)).toBe('Em que ano seus avós, Davi e Eva, se casaram?');
  expect(questionFor('mother', wedding)).toBe('Em que ano Davi e Eva se casaram?');
  expect(subjectFor(wedding)).toBe('Ano do casamento de Davi Lago e Eva Vale');
});

test('speaks to the person about their own life', () => {
  const own = about(RecollectionKind.WEDDING_PLACE, 'father', 'mother');
  expect(questionFor('mother', own)).toBe('Em que cidade você e Rui se casaram?');
  const birthday = about(RecollectionKind.BIRTHDAY, 'mother');
  expect(questionFor('mother', birthday)).toBe('Que dia você faz aniversário?');
});

test('offers the decades and the cities that fit', () => {
  const wedding = answerChoices(about(RecollectionKind.WEDDING, 'grandfather', 'grandmother'));
  expect(wedding.map(({ text }) => text)).toStrictEqual(
    ['1910', '1920', '1930'].map((year) => decadeText(Number(year))),
  );
  const cities = answerChoices(about(RecollectionKind.BIRTHPLACE, 'grandmother'));
  expect(cities.map(({ text }) => text)).toStrictEqual(['Porto/SP']);
  expect(answerChoices(about(RecollectionKind.PARENTS, 'grandmother'))).toStrictEqual([]);
});
