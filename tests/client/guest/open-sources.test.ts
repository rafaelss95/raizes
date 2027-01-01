import { expect, test } from 'vitest';
import { Filiation } from '#source/client/family/document-record';
import { openFiliations } from '#source/client/guest/open-sources';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const sheets = sampleFamily.people.slice(0, 1);
const documents = [sampleRecord({ id: 'marriage' })];
const filiations = [
  { documentId: 'marriage', paper: 'casamento de 1900', told: Filiation.NATURAL },
  { documentId: 'closed', paper: 'batismo de 1900', told: Filiation.NATURAL },
];

test('tells a guest what the papers call a child, without the closed papers', () => {
  const told = sheets.map((person) =>
    openFiliations({ ...person, filiations }, documents, new Set()),
  );
  expect(told.flatMap((sheet) => sheet.filiations)).toStrictEqual([
    { documentId: 'marriage', paper: 'casamento de 1900', told: Filiation.NATURAL },
    { paper: 'batismo de 1900', told: Filiation.NATURAL },
  ]);
});

test('tells a guest nothing when a parent is alive', () => {
  const told = sheets.map((person) =>
    openFiliations({ ...person, father: 'alive', filiations }, documents, new Set(['alive'])),
  );
  expect(told).toStrictEqual([{}]);
});
