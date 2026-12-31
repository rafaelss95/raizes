import { expect, test } from 'vitest';
import { computedFieldProblems } from '#source/checks/computed-field-rules';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

function problemsWith(changes: object): ReadonlyArray<string> {
  return computedFieldProblems(JSON.stringify({ ...storedFamilyWith({}), ...changes }));
}

test('accepts a file without the computed fields, and skips a closed one', () => {
  expect(problemsWith({})).toStrictEqual([]);
  expect(computedFieldProblems('closed')).toStrictEqual([]);
});

test('refuses each field that the site computes, and names nobody', () => {
  const place = { inText: 'no Porto', name: 'Porto', position: [0, 0] };
  expect(
    problemsWith({
      branches: [{ basePeople: ['start'], explanation: 'x', id: 'a', name: 'A', side: 'father' }],
      documents: [
        { sheets: [{ file: 'doc-01.webp' }], thumbnail: 'doc-01-thumb.webp' },
        { sheets: [{ file: 'doc-01.webp' }], thumbnail: 'doc-02-thumb.webp' },
      ],
      hypotheses: [
        { badge: 'x', branch: 'x', isClue: true, personIds: ['start'] },
        { branch: 'x', isClue: true },
      ],
      people: [{ ...storedPerson('start'), children: [], shortBirth: '' }],
      places: { porto: { ...place, fromText: 'de Porto' } },
      updateText: 'x',
    }),
  ).toStrictEqual([
    'The root of the family data writes what the site computes: updateText',
    'Branch 1 of the family data writes what the site computes: explanation',
    'Document 1 of the family data writes what the site computes: thumbnail',
    'Hypothesis 1 of the family data writes what the site computes: badge, branch',
    'Person 1 of the family data writes what the site computes: children, shortBirth',
    'Place 1 of the family data writes what the site computes: fromText',
  ]);
});

test('refuses someone with no link to the rest of the tree', () => {
  const child = storedPerson('child', { father: 'start' });
  const people = [storedPerson('start'), storedPerson('lost'), child];
  expect(problemsWith({ people })).toStrictEqual([
    'Person 2 of the family data has no link to the rest of the tree',
  ]);
});
