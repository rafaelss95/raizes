import { expect, test, vi } from 'vitest';
import { DocumentAccess } from '#source/client/family/document-access';
import { familyOrNull } from '#source/client/family/family-file';
import { sampleFamily } from '#tests/support/sample-family';
import { sceneFamily } from '#tests/support/scene-family';

test('reads the file of a family', () =>
  expect(familyOrNull(JSON.stringify(sampleFamily))).toStrictEqual(sampleFamily));

test('reads the text once when no name is left to fill in', () => {
  const text = JSON.stringify(sampleFamily);
  const read = vi.spyOn(JSON, 'parse');
  familyOrNull(text);
  expect(read).toHaveBeenCalledOnce();
  read.mockRestore();
});

test('reads who may open each document from what the file says', () => {
  const [document] = sceneFamily.documents;
  const written = [
    { ...document, isReserved: true },
    { ...document, isReserved: false },
    { ...document, access: DocumentAccess.LOCKED },
    document,
  ];
  const text = JSON.stringify({ ...sceneFamily, documents: written });
  expect(familyOrNull(text)?.documents).toStrictEqual([
    { ...document, access: DocumentAccess.RESERVED },
    { ...document, access: DocumentAccess.FAMILY },
    { ...document, access: DocumentAccess.LOCKED },
    document,
  ]);
});

test.each(['', '{', 'null', '[]', '{}', '{"people":[]}', '{"documents":[],"people":{}}'])(
  'refuses a file with "%s"',
  (text) => expect(familyOrNull(text)).toBeNull(),
);
