import { expect, test, vi } from 'vitest';
import type { DocumentRecord } from '#source/client/family/document-record';
import { setFamily } from '#source/client/family/family-store';
import { citationsOf } from '#source/client/questions/document-citations';
import { citedPerson } from '#tests/support/recorded-document';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

test('reads each document once, however many people ask', () => {
  const read = vi.fn<() => void>();
  const people = [
    citedPerson('Ruy', { match: { personId: 'father' } }),
    citedPerson('Ruya', { match: { isProbable: true, personId: 'mother' } }),
  ];
  const watched = {
    ...sampleRecord({ year: '1901' }),
    get record(): DocumentRecord {
      read();
      return { facts: [], people };
    },
  };
  const documents = [watched, watched];
  setFamily({ ...sampleFamily, documents });
  const names = sampleFamily.people.flatMap((person) =>
    citationsOf(person.id).map(({ name }) => name),
  );
  expect(names).toStrictEqual(['Ruy', 'Ruy']);
  expect(read).toHaveBeenCalledTimes(documents.length);
});
