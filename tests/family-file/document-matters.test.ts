import { expect, test } from 'vitest';
import type { CitedPerson, DocumentMatter } from '#source/client/family/document-record';
import type { Discovery } from '#source/client/family/family-types';
import { DocumentRole, MatterKind } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { matterDiscoveries } from '#source/family-file/document-matters';
import { citedPerson } from '#tests/support/recorded-document';
import { householdHead, householdList, householdOf } from '#tests/support/recorded-household';

const subject = { ...householdHead(), role: DocumentRole.SUBJECT };

function discoveriesOf(
  matter: DocumentMatter,
  people: ReadonlyArray<CitedPerson>,
): ReadonlyArray<Discovery> {
  const document = householdList('1800', []);
  const record = { facts: [], matters: [matter], people };
  return matterDiscoveries(householdOf([{ ...document, record }]));
}

test('completes a case with the name, the place, the year, and the age', () => {
  const people = [
    subject,
    citedPerson('2', { match: { personId: 'heir' } }),
    citedPerson('3', { match: { personId: 'wife' } }),
  ];
  const matter = { kind: MatterKind.ARREST, placeId: 'porto', text: 'Bruno Lago was there.' };
  expect(discoveriesOf(matter, people)).toStrictEqual([
    {
      documentIds: ['list-1800'],
      id: 'arrest-list-1800',
      label: 'Prisão, Porto, 1800',
      personIds: ['head', 'heir'],
      text: 'Bruno Lago was there. Abel Lago tinha cerca de 30 anos.',
      title: 'Abel Lago',
      topic: DiscoveryTopic.CRIME,
    },
  ]);
});

test('warns about a doubtful person, and uses the year of the case', () => {
  const match = { isProbable: true, personId: 'heir', reason: 'The same name' };
  const matter = { kind: MatterKind.RAID, text: 'A raid.', year: '1799' };
  expect(discoveriesOf(matter, [{ ...subject, match }])).toMatchObject([
    {
      label: 'Ataque, 1799',
      text: 'A raid.',
      topic: DiscoveryTopic.SLAVERY,
      warning: 'The same name',
    },
  ]);
});

test('leaves out a case about nobody of the tree, and what other cards tell', () => {
  const text = 'A text.';
  expect(discoveriesOf({ kind: MatterKind.ARREST, text }, [citedPerson('1')])).toStrictEqual([]);
  expect(discoveriesOf({ kind: MatterKind.SLAVERY, text }, [subject])).toStrictEqual([]);
});
