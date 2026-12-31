import { expect, test } from 'vitest';
import { originLines } from '#source/client/family/document-origin';
import { recordedDocument } from '#tests/support/recorded-family';

test('gives the place and the link of a document found on the web', () => {
  const found = { ...recordedDocument('found'), address: 'https://example.org/book' };
  expect(originLines(found)).toStrictEqual([found.location, 'https://example.org/book']);
});

test('gives only the place of a copy the family keeps', () => {
  const kept = { ...recordedDocument('kept'), address: 'documents/kept.webp' };
  expect(originLines(kept)).toStrictEqual([kept.location]);
});
