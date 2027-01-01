import { expect, test } from 'vitest';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { familyDocument } from '#tests/support/drive-family';
import { mapFamily } from '#tests/support/map-family';

test('keeps only what the daily check reads', () => {
  const documents = [
    familyDocument('baptism', 'Batismo de Gil', { modernText: 'Batizado.' }),
    familyDocument('letter', 'Carta', { kind: 'Carta' }),
    familyDocument('clue', 'Batismo', { isClue: true }),
  ];
  const text = treeWatchFile({ ...mapFamily, documents });
  expect(JSON.parse(text)).toMatchObject({
    documents: [{ id: 'baptism', modernText: 'Batizado.', sheets: [] }],
    places: {},
  });
  expect(text).not.toContain('Farol');
});
