import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { personOf, setFamily } from '#source/client/family/family-store';
import { lockedDocument } from '#source/client/family/locked-document';
import {
  documentCardHtml,
  documentsOf,
  linksWithoutDocument,
  personDocumentHtml,
} from '#source/client/scenes/documents/document-cards';
import {
  documentTexts,
  originalBookText,
  reservedDocumentText,
} from '#source/client/texts/documents-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { roleAs } from '#tests/support/access-role';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const reserved: FamilyDocument = { ...sampleDocument, access: DocumentAccess.RESERVED };

beforeEach(() => {
  vi.stubGlobal('location', new URL('https://example.com/'));
  setFamily(sceneFamily);
  setViewer(null);
  viewState.rootId = 'child';
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

test('writes the card of a document', () => {
  const card = documentCardHtml(sampleDocument);
  expect(card).toContain('data-document="book"');
  expect(card).not.toContain(documentTexts.clue);
  expect(documentCardHtml({ ...sampleDocument, isClue: true })).toContain(documentTexts.clue);
});

test('puts a lock over the picture of a reserved document that the reader may open', () => {
  const seal = `aria-label="${documentTexts.reserved}"`;
  expect(documentCardHtml(sampleDocument)).not.toContain(seal);
  expect(documentCardHtml(reserved)).toContain(seal);
  const locked = { ...sampleDocument, access: DocumentAccess.LOCKED };
  expect(documentCardHtml(locked)).not.toContain(seal);
});

test('shows the documents of a person', () => {
  expect(documentsOf('grandfather').map((own) => personDocumentHtml(own))).toStrictEqual([
    expect.stringContaining(originalBookText('1900')),
  ]);
  expect(documentsOf('child')).toStrictEqual([]);
});

test('hides the link that the document already carries', () => {
  const ownLink = { address: 'https://example.com/two', title: 'Two' };
  const links = [
    { address: 'https://example.com/one', isInDocuments: true, title: 'One' },
    ownLink,
  ];
  expect(linksWithoutDocument({ ...personOf('grandfather'), links })).toStrictEqual([ownLink]);
  expect(linksWithoutDocument({ ...personOf('child'), links })).toStrictEqual(links);
});

test('shows a locked card that says only the kind and the year', () => {
  setFamily({ ...sceneFamily, documents: [reserved] });
  const card = documentCardHtml(lockedDocument(reserved));
  expect(card).toContain('locked-thumbnail');
  expect(card).toContain(reservedDocumentText('1900'));
  expect(card).not.toContain(sampleDocument.title);
  expect(card).not.toContain('<img');
  expect(documentCardHtml(reserved)).toContain(documentTexts.reserved);
});

test('shows the owner the locked card that another person sees', () => {
  setFamily({ ...sceneFamily, documents: [reserved] });
  setViewer('child');
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  viewState.rootId = 'aunt';
  const cards = documentsOf('grandfather').map((own) => personDocumentHtml(own));
  expect(cards.join('')).toContain('locked-thumbnail');
});
