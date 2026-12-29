import { expect, test } from 'vitest';
import { familyOrNull } from '#source/client/family/family-file';
import { sampleFamily } from '#tests/support/sample-family';

test('reads the file of a family', () => {
  expect(familyOrNull(JSON.stringify(sampleFamily))).toStrictEqual(sampleFamily);
});

test.each(['', '{', 'null', '[]', '{}', '{"people":[]}', '{"documents":[],"people":{}}'])(
  'refuses a file with "%s"',
  (text) => {
    expect(familyOrNull(text)).toBeNull();
  },
);
