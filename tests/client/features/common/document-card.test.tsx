import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { DocumentCard } from '#source/client/features/common/document-card';
import { documentTexts, reservedDocumentText } from '#source/client/texts/documents-texts';
import { familyWith } from '#tests/support/linked-family';
import { sampleRecord } from '#tests/support/sample-document';

const openDocument = vi.fn<(id: string) => void>();

beforeEach(() => {
  setFamily(familyWith({}));
  viewState.rootId = 'child';
  registerPageActions({ openDocument });
});

test('opens the document and shows its badges', () => {
  const familyDocument = sampleRecord({ id: 'lake', isClue: true, title: 'Lago' });
  render(<DocumentCard badge="Mar" familyDocument={familyDocument} note="Rio" />);
  const card = screen.getByRole('button');
  expect(card).toHaveTextContent(`Lago ${documentTexts.clue} MarRio`);
  fireEvent.click(card);
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('lake');
});

test('marks a reserved document with a seal', () => {
  render(<DocumentCard familyDocument={sampleRecord({ access: DocumentAccess.RESERVED })} />);
  expect(screen.getByLabelText(documentTexts.reserved)).toBeInTheDocument();
});

test('hides the picture and the note of a locked document', () => {
  const familyDocument = sampleRecord({ access: DocumentAccess.LOCKED });
  render(<DocumentCard familyDocument={familyDocument} note="Rio" />);
  expect(screen.getByRole('button')).toHaveTextContent(reservedDocumentText(familyDocument.year));
  expect(screen.queryByText('Rio')).not.toBeInTheDocument();
});
