import { expect, test } from 'vitest';
import { driveDocuments } from '#source/drive-copy/drive-documents';
import { familyDocument, familyWithDocuments } from '#tests/support/drive-family';

test('names each file with the year, the hypothesis, and the title', () => {
  const documents = driveDocuments(
    familyWithDocuments([
      familyDocument('second', 'Divergência: óbito de "Beto" / Lago', { isClue: true }),
      familyDocument('first', 'Batismo de Ana', { year: '1899' }),
    ]),
  );
  expect(documents.map((document) => document.fileName)).toStrictEqual([
    '1899 Batismo de Ana.pdf',
    '1900 HIPÓTESE Divergência, óbito de Beto Lago.pdf',
  ]);
});

test('joins the pictures of one inventory in one file', () => {
  const documents = driveDocuments(
    familyWithDocuments([
      familyDocument('one', 'Inventário de Gil, imagem 3, parte a', { location: 'Caixa 1' }),
      familyDocument('two', 'Inventário de Gil, imagem 3, parte b', { location: 'Caixa 1' }),
      familyDocument('three', 'Inventário de Gil, imagem 4', { location: 'Caixa 2' }),
    ]),
  );
  expect(documents).toMatchObject([
    {
      fileName: '1900 Inventário de Gil.pdf',
      id: 'one',
      location: 'Caixa 1; Caixa 2',
      pictures: ['documents/one.webp', 'documents/two.webp', 'documents/three.webp'],
    },
  ]);
});

test('never gives two files the same name', () => {
  const documents = driveDocuments(
    familyWithDocuments([
      familyDocument('one', 'Batismo: Ana'),
      familyDocument('two', 'Batismo, Ana'),
      familyDocument('three', 'Batismo, Ana?'),
    ]),
  );
  expect(new Set(documents.map((document) => document.fileName)).size).toBe(documents.length);
});
