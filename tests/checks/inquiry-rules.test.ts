import { expect, test } from 'vitest';
import { inquiryProblems } from '#source/checks/inquiry-rules';
import { familyOrNull } from '#source/client/family/family-file';
import { InquiryStepKind } from '#source/client/family/family-types';
import { inquiryOf } from '#tests/support/journal-entries';
import { questionFamily } from '#tests/support/question-family';

const sent = { date: '2026-03-10', kind: InquiryStepKind.SENT };

function problemsIn(text: string): ReadonlyArray<string> | null {
  const family = familyOrNull(text);
  return family == null ? null : inquiryProblems(family);
}

test('accepts a family with a good request, or with none', () => {
  expect(inquiryProblems(questionFamily())).toStrictEqual([]);
  expect(inquiryProblems({ ...questionFamily(), inquiries: [inquiryOf([sent])] })).toStrictEqual(
    [],
  );
});

test('names every wrong request', () => {
  const problems = inquiryProblems({
    ...questionFamily(),
    inquiries: [
      inquiryOf([sent, { ...sent, date: '2026-03-01' }], { personIds: ['stranger'] }),
      inquiryOf([{ ...sent, date: '10/03/2026' }]),
    ],
  });
  expect(problems).toStrictEqual([
    'Two inquiries have the same id',
    'Inquiry harbour is about somebody who is not in the tree',
    'Inquiry harbour has a wrong date, or steps out of order',
    'Inquiry harbour has a wrong date, or steps out of order',
  ]);
});

test('names a step that nobody knows', () => {
  const family = { ...questionFamily(), inquiries: [inquiryOf([sent])] };
  const text = JSON.stringify(family).replace(`"kind":"${InquiryStepKind.SENT}"`, '"kind":"lost"');
  expect(problemsIn(text)).toStrictEqual(['Inquiry harbour has an unknown step']);
});
