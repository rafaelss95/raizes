import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { addressesInSources, factSourceHtml, sourceHtml } from '#source/client/panel/source-links';
import { documentTexts } from '#source/client/texts/documents-texts';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const BOOK = 'https://books.test/2';

beforeEach(() => {
  setFamily({
    ...sampleFamily,
    documents: [sampleRecord(), sampleRecord({ id: 'clue', isClue: true, title: 'List of 1901' })],
    sourcePages: [{ address: BOOK, text: 'Book, page 2' }],
  });
});

test('opens the document of a source', () => {
  expect(sourceHtml('Baptism of Ana, 1901')).toBe(
    '<button class="source-link" type="button" data-document="baptism">Baptism of Ana, 1901</button>',
  );
  expect(sourceHtml('Baptism of Ana')).toContain('data-document="baptism"');
  expect(sourceHtml('List of 1901')).toContain(documentTexts.clue);
});

test('opens the page of a source outside the site', () => {
  expect(sourceHtml('Book, page 2')).toContain(`href="${BOOK}" target="_blank"`);
});

test('keeps the text of a source with neither, and links who told it', () => {
  expect(sourceHtml('Notebook')).toBe('Notebook');
  expect(sourceHtml('Eva do Bosque')).toContain('data-go-to="aunt"');
});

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
