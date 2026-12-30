import { expect, test } from 'vitest';
import { driveDocuments } from '#source/drive-copy/drive-documents';
import { driveIndexHtml } from '#source/drive-copy/drive-index';
import { familyDocument, familyWithDocuments } from '#tests/support/drive-family';

const NOW = new Date('2026-12-31T01:00:00Z');

test('links each document to its file and to its origin', () => {
  const documents = driveDocuments(
    familyWithDocuments([
      familyDocument('one', 'Batismo de Ana & Beto', { address: 'https://example.test/1' }),
      familyDocument('two', 'Óbito de Gil', { isClue: true }),
    ]),
  );
  const html = driveIndexHtml(documents, new Map([['one', 'drive-1']]), NOW);
  expect(html).toContain('Última atualização: 30/12/2026. Total: 2 documentos.');
  expect(html).toContain(
    '<a href="https://drive.google.com/file/d/drive-1/view">1900 Batismo de Ana &amp; Beto.pdf</a>',
  );
  expect(html).toContain('Livro de one. <a href="https://example.test/1">Ver a origem</a>');
  expect(html).toContain('<td>1900 HIPÓTESE Óbito de Gil.pdf</td>');
  expect(html).toContain('<td>Livro de two</td><td>Hipótese</td>');
});
