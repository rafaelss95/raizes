import { expect, test } from 'vitest';
import type { StoredDocument, StoredPerson } from '#source/family-file/stored-family';
import { LifeFact } from '#source/client/family/family-types';
import { computedFamily } from '#source/family-file/computed-family';
import { sampleRecord } from '#tests/support/sample-document';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const BAPTISM = '05/02/1901, Lago/SP';

function sourcesWith(document: Partial<StoredDocument>, changes?: Partial<StoredPerson>): unknown {
  const documents = [sampleRecord({ ownerIds: ['start'], ...document })];
  const people = [storedPerson('start', changes ?? { baptism: BAPTISM })];
  return computedFamily(storedFamilyWith({ documents, people })).people.at(0)?.factSources;
}

test('gives a date the document of the same kind and year', () => {
  expect(sourcesWith({})).toStrictEqual({ [LifeFact.BAPTISM]: ['baptism'] });
  expect(sourcesWith({ kind: 'Óbito' }, { death: '1901' })).toStrictEqual({
    [LifeFact.DEATH]: ['baptism'],
  });
});

test('gives none of another kind, year, or person, and none that is only a clue', () => {
  expect(sourcesWith({ kind: 'Óbito' })).toBeUndefined();
  expect(sourcesWith({ year: '1902' })).toBeUndefined();
  expect(sourcesWith({ ownerIds: ['other'] })).toBeUndefined();
  expect(sourcesWith({ isClue: true })).toBeUndefined();
});

test('keeps the source that the file writes', () => {
  const factSources = { baptism: ['https://books.test'] };
  expect(sourcesWith({}, { baptism: BAPTISM, factSources })).toStrictEqual(factSources);
});
