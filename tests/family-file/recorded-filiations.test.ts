import { expect, test } from 'vitest';
import type { Citation } from '#source/family-file/citations';
import { Filiation } from '#source/client/family/document-record';
import { recordedFiliations } from '#source/family-file/recorded-filiations';
import { citedPerson, recordedDocument } from '#tests/support/recorded-document';
import { storedPerson } from '#tests/support/stored-family';

const late = storedPerson('ana', { isDeceased: true });

function citation(year: string, filiation?: Filiation): Citation {
  const cited = citedPerson('1', { ...(filiation != null && { filiation }) });
  const document = recordedDocument([cited], { id: `death-${year}`, kind: 'Óbito', year });
  return { cited, document, record: { facts: [], people: [cited] } };
}

test('keeps what each paper says, in the order of the years', () => {
  const citations = [
    citation('1945', Filiation.ILLEGITIMATE),
    citation('1930'),
    citation('1927', Filiation.LEGITIMATE),
  ];
  expect(recordedFiliations(late, citations)).toStrictEqual({
    filiations: [
      { documentId: 'death-1927', paper: 'óbito de 1927', told: Filiation.LEGITIMATE },
      { documentId: 'death-1945', paper: 'óbito de 1945', told: Filiation.ILLEGITIMATE },
    ],
  });
});

test('says nothing of the living, nor when every paper says legitimate', () => {
  const natural = [citation('1945', Filiation.NATURAL)];
  expect(recordedFiliations(storedPerson('ana'), natural)).toStrictEqual({});
  expect(recordedFiliations(late, [citation('1945', Filiation.LEGITIMATE)])).toStrictEqual({});
});
