import { expect, test } from 'vitest';
import { readAnswer } from '#source/client/recollections/read-answer';
import { RecollectionKind } from '#source/client/recollections/recollection-kind';
import { parentAnswerText, recollectionTexts } from '#source/client/texts/recollection-texts';

const TODAY = new Date('2026-12-30T12:00:00Z');

test('keeps only the parents that were written', () => {
  const form = new Map([
    ['recollection-father', '  '],
    ['recollection-mother', ' Ana Sol '],
  ]);
  expect(readAnswer(form, RecollectionKind.PARENTS, TODAY)).toStrictEqual({
    answers: [parentAnswerText(recollectionTexts.mother, 'Ana Sol')],
    problem: null,
  });
});

test('asks for an answer when nothing was written', () =>
  expect(readAnswer(new Map(), RecollectionKind.BIRTHPLACE, TODAY)).toStrictEqual({
    answers: [],
    problem: recollectionTexts.emptyAnswer,
  }));
