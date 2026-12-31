import { expect, test } from 'vitest';
import {
  coupleText,
  kinshipCopyText,
  kinshipSentenceText,
  marriedWords,
} from '#source/client/texts/kinship-dialog-texts';

const facts = {
  hasUnionEnded: false,
  isSubjectFemale: true,
  kinship: 'avó',
  marriedWord: marriedWords.feminine,
  otherName: 'Ana',
  subjectName: 'Lia',
};

test.each([
  { changes: {}, sentence: 'Lia é avó de Ana' },
  { changes: { otherName: null }, sentence: 'Lia é sua avó' },
  {
    changes: { isSubjectFemale: false, kinship: 'tio', otherName: null, subjectName: 'Davi' },
    sentence: 'Davi é seu tio',
  },
  { changes: { kinship: 'prima do pai', otherName: null }, sentence: 'Lia é prima do seu pai' },
  { changes: { kinship: 'filha da prima', otherName: null }, sentence: 'Lia é filha da sua prima' },
  { changes: { kinship: 'cônjuge' }, sentence: 'Lia é casada com Ana' },
  { changes: { kinship: 'cônjuge', otherName: null }, sentence: 'Lia é casada com você' },
  {
    changes: { hasUnionEnded: true, kinship: 'ex-cônjuge', subjectName: null },
    sentence: 'Você foi casada com Ana',
  },
])('writes "$sentence"', ({ changes, sentence }) => {
  expect(kinshipSentenceText({ ...facts, ...changes })).toBe(sentence);
});

test('copies the sentence with the way between the two people', () => {
  expect(kinshipCopyText('Lia é avó de Ana', ['Ana', 'Beto', 'Lia'])).toBe(
    'Lia é avó de Ana.\nCaminho: Ana > Beto > Lia',
  );
  expect(coupleText('Ana', 'Beto')).toBe('Ana e Beto');
});
