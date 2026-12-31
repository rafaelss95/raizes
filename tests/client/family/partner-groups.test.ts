import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { partnerGroups } from '#source/client/family/partner-groups';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
});

test('separates who is married from who no longer is', () => {
  expect(partnerGroups('father', ['mother', 'stepmother'])).toStrictEqual([
    { ids: ['mother'], label: capitalized(kinshipCopy.formerSpouse.feminine) },
    { ids: ['stepmother'], label: capitalized(kinshipCopy.spouse.feminine) },
  ]);
});

test('names together the partners with the same word', () => {
  expect(partnerGroups('grandfather', ['grandmother', 'stepmother'])).toStrictEqual([
    {
      ids: ['grandmother', 'stepmother'],
      label: panelCopy.severalPartners(capitalized(kinshipCopy.spouse.feminine)),
    },
  ]);
});
