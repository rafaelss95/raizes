import { expect, test } from 'vitest';
import { MistakeKind } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { writtenMistakes } from '#source/family-file/paper-mistakes';
import { householdList, householdOf } from '#tests/support/recorded-household';

test('tells what the paper says, what is right, and how we know it', () => {
  const mistake = { personIds: ['head'], proof: 'The next page says so.', right: '1800' };
  const mistakes = [
    { ...mistake, kind: MistakeKind.PAPER, written: '"1700"' },
    { ...mistake, kind: MistakeKind.INDEX, personIds: ['head', 'wife'], written: '1900' },
  ];
  const document = householdList('1800', []);
  const record = { facts: [], mistakes, people: [] };
  expect(writtenMistakes(householdOf([{ ...document, record }, document]))).toStrictEqual([
    {
      documentIds: ['list-1800'],
      id: 'mistake-list-1800-1',
      label: 'Engano no papel, 1800',
      personIds: ['head'],
      text: 'O papel traz "1700". O certo é 1800. The next page says so.',
      title: 'Abel Lago',
      topic: DiscoveryTopic.MISTAKE,
    },
    {
      documentIds: ['list-1800'],
      id: 'mistake-list-1800-2',
      label: 'Engano no índice, 1800',
      personIds: ['head', 'wife'],
      text: 'O índice do FamilySearch traz 1900. O certo é 1800. The next page says so.',
      title: 'Abel Lago e Alba Vale',
      topic: DiscoveryTopic.MISTAKE,
    },
  ]);
});
