import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { DocumentOpening } from '#source/client/app/page-actions';
import { registerPageActions } from '#source/client/app/page-actions';
import { setFamily } from '#source/client/family/family-store';
import { SourceText } from '#source/client/features/common/source-text';
import { documentTexts } from '#source/client/texts/documents-texts';
import { buttonNamed } from '#tests/client/windows/served-screen';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const BOOK = 'https://books.test/2';
const openDocument = vi.fn<(id: string, opening?: DocumentOpening) => void>();
const openPerson = vi.fn<(id: string) => void>();

beforeEach(() => {
  vi.clearAllMocks();
  registerPageActions({ openDocument, openPerson });
  setFamily({
    ...sampleFamily,
    documents: [sampleRecord({ id: 'clue', isClue: true, title: 'List of 1901' })],
    sourcePages: [{ address: BOOK, text: 'Book, page 2' }],
  });
});

test('opens the document of a source, and says that it is a clue', () => {
  render(<SourceText source="List of 1901" />);
  expect(screen.getByText(documentTexts.clue)).toBeVisible();
  buttonNamed('List of 1901').click();
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('clue');
});

test('leads to the page of a source outside the site', () => {
  render(<SourceText source="Book, page 2" />);
  const link = screen.getByRole('link', { name: 'Book, page 2' });
  expect(link).toHaveAttribute('href', BOOK);
  expect(link).toHaveAttribute('target', '_blank');
});

test('leads to who told it, and keeps the rest as text', () => {
  render(<SourceText source="Eva do Bosque e Jornal <1>" />);
  buttonNamed('Eva do Bosque').click();
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  expect(document.body).toHaveTextContent('Eva do Bosque e Jornal <1>');
});
