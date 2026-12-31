import { expect, test } from 'vitest';
import { DocumentRole } from '#source/client/family/document-record';
import { driveDocuments } from '#source/drive-copy/drive-documents';
import { familyDocument, familyWithDocuments } from '#tests/support/drive-family';
import { citedPerson } from '#tests/support/recorded-document';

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
      familyDocument('probate-image-03-a', 'Inventário de Gil, imagem 3, parte a', {
        location: 'Caixa 1',
      }),
      familyDocument('probate-image-03-b', 'Inventário de Gil, imagem 3, parte b', {
        location: 'Caixa 1',
      }),
      familyDocument('probate-image-04', 'Inventário de Gil, imagem 4', { location: 'Caixa 2' }),
    ]),
  );
  expect(documents).toMatchObject([
    {
      fileName: '1900 Inventário de Gil.pdf',
      id: 'probate',
      location: 'Caixa 1; Caixa 2',
      pictures: [
        'documents/probate-image-03-a.webp',
        'documents/probate-image-03-b.webp',
        'documents/probate-image-04.webp',
      ],
    },
  ]);
});

test('keeps the identifier of an inventory that loses its first picture', () => {
  const parts = [
    familyDocument('probate-image-03', 'Inventário de Gil, imagem 3'),
    familyDocument('probate-image-04', 'Inventário de Gil, imagem 4'),
  ];
  const [whole] = driveDocuments(familyWithDocuments(parts));
  const [shorter] = driveDocuments(familyWithDocuments(parts.slice(1)));
  expect(shorter?.id).toBe(whole?.id);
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

test('names the role with the sex that the tree tells', () => {
  const heirs = [
    citedPerson('Ana', { match: { personId: 'child' }, role: DocumentRole.HEIR }),
    citedPerson('Beto', { match: { personId: 'father' }, role: DocumentRole.HEIR }),
    citedPerson('Darci', { role: DocumentRole.HEIR }),
    citedPerson('Eva', { match: { personId: 'aunt' }, role: DocumentRole.WITNESS }),
  ];
  const [found] = driveDocuments(
    familyWithDocuments([
      familyDocument('probate', 'Inventário de Gil', { record: { facts: [], people: heirs } }),
    ]),
  );
  expect(found?.people).toStrictEqual([
    'Ana (herdeira)',
    'Beto (herdeiro)',
    'Darci (herdeiro ou herdeira)',
    'Eva (testemunha)',
  ]);
});
