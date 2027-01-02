import { beforeEach, expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => setFamily(sampleFamily));

test('gives the list of the family as it is when nobody else is looking', () =>
  expect(shownDocuments()).toBe(sampleFamily.documents));
