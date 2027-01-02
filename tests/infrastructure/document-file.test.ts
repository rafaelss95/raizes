import { expect, test } from 'vitest';
import { documentFileOf } from '#source/infrastructure/document-file';

test.each(['doc-12', 'doc-12-thumb', 'doc-12-ink-10', 'doc-12-strip-1'])(
  'guards %s with the access of its document',
  (name) => expect(documentFileOf(`/documents/${name}.webp`)).toBe('doc-12'),
);

test.each(['portrait-1', 'doc-12-ink', 'doc-12-other-1'])('knows no document for %s', (name) =>
  expect(documentFileOf(`/documents/${name}.webp`)).toBeNull(),
);
