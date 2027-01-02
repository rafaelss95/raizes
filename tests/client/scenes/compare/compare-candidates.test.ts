import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { pickerGroups } from '#source/client/scenes/compare/compare-candidates';
import { compareTexts } from '#source/client/texts/compare-texts';
import { agedPerson, recordedDocument, recordedFamily } from '#tests/support/recorded-family';

const people = ['aunt'];
const against = recordedDocument('against', {
  cited: [agedPerson({ age: '70 anos' })],
});

test('puts first the documents that disagree, then the ones about the same people', () => {
  setFamily(
    recordedFamily([
      recordedDocument('other-family'),
      recordedDocument('same', { cited: [], ownerIds: people }),
      against,
      recordedDocument('open', { ownerIds: people }),
    ]),
  );
  const groups = pickerGroups('open').map(({ documents, title }) => [
    title,
    documents.map(({ id }) => id),
  ]);
  expect(groups).toStrictEqual([
    [compareTexts.disagreeing, ['against']],
    [compareTexts.samePeople, ['same']],
    [compareTexts.otherDocuments, ['other-family']],
  ]);
});

test('keeps every document in one group before the first choice', () => {
  setFamily(recordedFamily([recordedDocument('one'), recordedDocument('two')]));
  expect(pickerGroups(null).map(({ title }) => title)).toStrictEqual([compareTexts.otherDocuments]);
});
