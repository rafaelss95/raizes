import { expect, test } from 'vitest';
import type { DocumentMistake } from '#source/client/family/document-record';
import { mistakeProblems } from '#source/checks/mistake-rules';
import { MistakeKind } from '#source/client/family/document-record';

const MISSING = 'a mistake that its transcription does not have';
const mistake = {
  kind: MistakeKind.PAPER,
  personIds: ['x'],
  proof: 'The birth.',
  right: '83 years',
  written: 'the name as "Abel Lago"',
};

function problemsWith(
  changes: Partial<DocumentMistake> = {},
  transcription = 'com83diasabellagodeidade',
): ReadonlyArray<string> {
  return mistakeProblems({ ...mistake, ...changes }, { personIds: new Set(['x']), transcription });
}

test('accepts words that the transcription has', () => expect(problemsWith()).toStrictEqual([]));

test('refuses words that the transcription does not have, or no words at all', () => {
  expect(problemsWith({ written: '"Abel Serra"' })).toStrictEqual([MISSING]);
  expect(problemsWith({ written: 'the name' })).toStrictEqual([MISSING]);
});

test('does not look for the words of an index, or without a transcription', () => {
  expect(problemsWith({ kind: MistakeKind.INDEX, written: '1900' })).toStrictEqual([]);
  expect(problemsWith({ written: '1900' }, '')).toStrictEqual([]);
});

test('refuses a mistake about nobody, or without how we know it', () =>
  expect(problemsWith({ personIds: ['nobody'], proof: '' })).toStrictEqual([
    'a mistake about nobody of the tree',
    'a mistake without what is written, what is right, or how we know it',
  ]));
