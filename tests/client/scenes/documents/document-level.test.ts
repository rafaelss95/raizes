import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { family } from '#source/client/family/family-store';
import { lockedDocument } from '#source/client/family/locked-document';
import {
  documentCardHtml,
  documentsOf,
  personDocumentHtml,
} from '#source/client/scenes/documents/document-cards';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import {
  documentLevelTexts,
  documentTexts,
  lockedTexts,
  reservedDocumentText,
} from '#source/client/texts/documents-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { anyValue, elementsLike } from '#tests/client/scenes/fakes/element-look';
import {
  pageElement,
  pageElementLike,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { roleAs } from '#tests/support/access-role';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const reserved: FamilyDocument = { ...sampleDocument, access: DocumentAccess.RESERVED };
const showToast = vi.fn<(text: string) => void>();
const nobody = roleAs(AccessProfile.FAMILY);
const owner = roleAs(AccessProfile.OWNER, true);

async function openBook(document: FamilyDocument): Promise<void> {
  setBuiltFamily({ ...sceneFamily, documents: [document] }, { entries: [] });
  showFakePage({});
  registerPageActions({ renderPanel: vi.fn<() => void>(), showToast });
  startDocuments();
  pageAction('openDocument')('book');
  await passTime(1);
}

async function chooseLevel(level: string): Promise<void> {
  pageElementLike({ data: { level }, inside: 'document-level' }).fire('click');
  await passTime(1);
}

beforeEach(() => {
  showFakePage({});
  setBuiltFamily(sceneFamily, { entries: [] });
  viewState.rootId = 'child';
  setViewer('child');
  setAccessRole(nobody);
});

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
  setAccessRole(nobody);
  setViewer(null);
  vi.clearAllMocks();
});

test('shows a locked card that says only the kind and the year', () => {
  const card = documentCardHtml(lockedDocument(reserved));
  expect(card).toContain('locked-thumbnail');
  expect(card).toContain(reservedDocumentText('1900'));
  expect(card).not.toContain(sampleDocument.title);
  expect(card).not.toContain('<img');
  expect(documentCardHtml(reserved)).toContain(documentTexts.reserved);
});

test('opens a closed document on the lock, without its text or a way in', async () => {
  await openBook(lockedDocument(reserved));
  expect(pageElement('document').classList.contains('locked')).toBe(true);
  expect(pageElement('locked-note').textContent).toBe(lockedTexts.note);
  expect(pageElement('document-skip').hidden).toBe(true);
  expect(pageElement('document-level').hidden).toBe(true);
  expect(elementsLike({ data: { line: anyValue } }, pageElement('document-original'))).toHaveLength(
    0,
  );
});

test('shows the owner what another person sees, with a way back to their own', async () => {
  setAccessRole(owner);
  viewState.rootId = 'aunt';
  await openBook(reserved);
  const cards = documentsOf('grandfather').map((own) => personDocumentHtml(own));
  expect(cards.join('')).toContain('locked-thumbnail');
  expect(pageElement('document').classList.contains('locked')).toBe(true);
  pageElement('document-skip').fire('click');
  await passTime(1);
  expect(pageElement('document').classList.contains('locked')).toBe(false);
  expect(pageElement('document-title').textContent).toContain(sampleDocument.title);
});

test('keeps open for the owner what the other person may open', async () => {
  setAccessRole(owner);
  viewState.rootId = 'grandfather';
  await openBook(reserved);
  expect(pageElement('document').classList.contains('locked')).toBe(false);
});

test('changes who may open a document', async () => {
  setAccessRole(owner);
  await openBook(sampleDocument);
  const request = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ ok: true })));
  vi.stubGlobal('fetch', request);
  await chooseLevel('family');
  expect(request).not.toHaveBeenCalled();
  await chooseLevel('reserved');
  expect(request).toHaveBeenCalledWith(
    '/api/documents/book',
    expect.objectContaining({ body: '{"isReserved":true}', method: 'PUT' }),
  );
  expect(family().documents).toMatchObject([{ access: DocumentAccess.RESERVED }]);
  expect(showToast).toHaveBeenLastCalledWith(documentLevelTexts.savedReserved);
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({}, { status: 500 })));
  await chooseLevel('family');
  expect(family().documents).toMatchObject([{ access: DocumentAccess.RESERVED }]);
  expect(pageElement('document-level').textContent).toContain(documentLevelTexts.reservedNote);
});
