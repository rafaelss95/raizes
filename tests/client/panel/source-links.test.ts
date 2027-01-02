import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import {
  addressesInSources,
  factSourceHtml,
  factSourceLink,
  sourceLink,
  SourceKind,
} from '#source/client/panel/source-links';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const BOOK = 'https://books.test/2';

beforeEach(() =>
  setFamily({
    ...sampleFamily,
    documents: [sampleRecord(), sampleRecord({ id: 'clue', isClue: true, title: 'List of 1901' })],
    sourcePages: [{ address: BOOK, text: 'Book, page 2' }],
  }),
);

test('opens the document of a source', () => {
  const title = 'Baptism of Ana, 1901';
  expect(sourceLink(title)).toMatchObject({
    document: { id: 'baptism' },
    hasClueBadge: true,
    text: title,
  });
  expect(sourceLink('Baptism of Ana')).toMatchObject({ document: { id: 'baptism' } });
  expect(sourceLink('List of 1901')).toMatchObject({
    document: { id: 'clue' },
    hasClueBadge: true,
  });
});

test('opens the page of a source outside the site', () =>
  expect(sourceLink('Book, page 2')).toMatchObject({ address: BOOK, kind: SourceKind.PAGE }));

test('keeps the text of a source with neither', () =>
  expect(sourceLink('Notebook')).toStrictEqual({ kind: SourceKind.TEXT, text: 'Notebook' }));

test('leaves the clue badge out of the source of a fact', () =>
  expect(factSourceLink('clue')).toMatchObject({ hasClueBadge: false }));

test('writes the source of a fact with its own words', () => {
  expect(factSourceHtml('baptism', 'Read')).toContain('data-document="baptism">Read</button>');
  expect(factSourceHtml('baptism')).toContain('>Baptism of Ana, 1901</button>');
  expect(factSourceHtml(BOOK)).toContain(`href="${BOOK}"`);
  expect(factSourceHtml('nowhere')).toBe('');
});

test('knows the addresses the sources already open', () => {
  const addresses = addressesInSources(['Baptism of Ana, 1901', 'Book, page 2', 'Notebook']);
  expect([...addresses]).toStrictEqual(['https://records.test/1', BOOK]);
});
