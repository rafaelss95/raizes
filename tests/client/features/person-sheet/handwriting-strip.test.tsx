import { screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { guestFamily } from '#source/client/guest/guest-family';
import { openPaperText } from '#source/client/texts/lineage-texts';
import { handwritingNote } from '#source/client/texts/panel-texts';
import { showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { changedPerson, writtenFamily } from '#tests/support/written-family';

function guestHandwriting(family: Family): Person['handwriting'] {
  return guestFamily(family).people.find(({ id }) => id === 'father')?.handwriting;
}

beforeEach(() => {
  viewState.rootId = 'child';
});

test('shows the written name above the lines and opens its document', () => {
  const openDocument = vi.fn<(id: string, options: unknown) => void>();
  registerPageActions({ openDocument });
  setFamily(writtenFamily());
  showSheet('grandfather');
  const strip = screen.getByRole('button', { name: openPaperText('Sample book') });
  expect(strip).toHaveTextContent(handwritingNote('1900'));
  expect(screen.getByTestId('sheet-body')).toContainElement(strip);
  strip.click();
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book', { personId: 'grandfather' });
});

test('shows nothing of a document that the person cannot open', () => {
  const family = writtenFamily();
  const documents = family.documents.map((document) => ({
    ...document,
    access: DocumentAccess.LOCKED,
  }));
  setFamily({ ...family, documents });
  showSheet('grandfather');
  expect(screen.queryByTestId('paper-strip')).toBeNull();
});

test('keeps for guests only the handwriting of an open document', () => {
  const family = writtenFamily();
  expect(guestHandwriting(family)?.documentId).toBe('book');
  const recentDocuments = family.documents.map((document) => ({ ...document, year: '1950' }));
  expect(guestHandwriting({ ...family, documents: recentDocuments })).toBeUndefined();
});

test('hides from guests a sentence that names a living person', () => {
  const handwriting = {
    documentId: 'book',
    inks: [],
    sentence: 'Father of Ana Clara.',
    strip: 'documents/doc-1-strip-father.webp',
  };
  const open = guestHandwriting(changedPerson(writtenFamily(), 'father', { handwriting }));
  expect(open?.strip).toBe(handwriting.strip);
  expect(open?.sentence).toBeUndefined();
});
