import { expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Heading, pathBetween } from '#source/client/family/kinship-path';
import { spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';

const LINE_LENGTH = 6;
const SECOND = 2;
function nameOf(index: number): string {
  return `in-law-${String(index)}`;
}

function parentlessOfSample(): Person {
  setFamily(sampleFamily);
  return personOf('companion');
}

test('searches the family once for all the relatives by marriage of a person', () => {
  const read = vi.fn<() => void>();
  const model = parentlessOfSample();
  const people = Array.from({ length: LINE_LENGTH }, (_inLaw, index) => ({
    ...model,
    id: nameOf(index),
    relationships: [spouseOf(nameOf(index - 1))],
    get siblings(): ReadonlyArray<string> {
      read();
      return [];
    },
  }));
  setFamily({ ...sampleFamily, people });
  expect(pathBetween(nameOf(0), nameOf(SECOND))).toStrictEqual([
    { heading: null, id: nameOf(0) },
    { heading: Heading.PARTNER, id: nameOf(1) },
    { heading: Heading.PARTNER, id: nameOf(SECOND) },
  ]);
  read.mockClear();
  expect(pathBetween(nameOf(0), nameOf(LINE_LENGTH - 1))).toHaveLength(LINE_LENGTH);
  expect(read).not.toHaveBeenCalled();
});

test('finds no way to who is not linked at all', () => {
  const model = parentlessOfSample();
  const alone = { ...model, relationships: [], siblings: [] };
  setFamily({
    ...sampleFamily,
    people: [
      { ...alone, id: 'one' },
      { ...alone, id: 'other' },
    ],
  });
  expect(pathBetween('one', 'other')).toStrictEqual([]);
});
