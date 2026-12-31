import { expect, test } from 'vitest';
import { accessRulesFile } from '#source/client/family/access-rules-file';
import { reservedFamily } from '#tests/support/reserved-family';

test('writes the rules that the Worker follows', () => {
  expect(JSON.parse(accessRulesFile(reservedFamily))).toMatchObject({
    branchesByPerson: { father: ['lago'] },
    documents: [
      { id: 'living', isReserved: true, people: ['child', 'father'] },
      { id: 'dead', isReserved: false },
    ],
    updates: [{ documentId: 'living', people: ['child', 'father'], update: { id: 'one' } }],
  });
});
