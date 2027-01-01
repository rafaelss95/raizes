import { expect, test } from 'vitest';
import { Filiation } from '#source/client/family/document-record';
import { filiationState, FiliationState } from '#source/client/family/filiation';
import { sampleFamily } from '#tests/support/sample-family';

const [person] = sampleFamily.people;

function stateOf(...words: ReadonlyArray<Filiation>): FiliationState | null {
  const filiations = words.map((told) => ({ paper: 'batismo de 1900', told }));
  return person == null ? null : filiationState({ ...person, filiations });
}

test('tells a natural child only when a paper says so', () => {
  expect(stateOf()).toBeNull();
  expect(stateOf(Filiation.LEGITIMATE)).toBeNull();
  expect(stateOf(Filiation.NATURAL, Filiation.ILLEGITIMATE)).toBe(FiliationState.NATURAL);
});

test('tells when the papers disagree', () => {
  expect(stateOf(Filiation.LEGITIMATE, Filiation.ILLEGITIMATE)).toBe(FiliationState.DISPUTED);
});
