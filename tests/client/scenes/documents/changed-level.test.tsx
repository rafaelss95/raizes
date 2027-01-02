import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { family, personOf } from '#source/client/family/family-store';
import { lockedDocument } from '#source/client/family/locked-document';
import {
  documentLevelTexts,
  lockedAsText,
  lockedTexts,
} from '#source/client/texts/documents-texts';
import { setBuiltFamily } from '#source/client/tree-changes/changes-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
  openReader,
  passTime,
  pressPart,
  reader,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { roleAs } from '#tests/support/access-role';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const reserved: FamilyDocument = { ...sampleDocument, access: DocumentAccess.RESERVED };
const showToast = vi.fn<(text: string) => void>();
const nobody = roleAs(AccessProfile.FAMILY);
const owner = roleAs(AccessProfile.OWNER, true);

async function chooseLevel(name: string): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name }));
  await passTime(1);
}

beforeEach(() => {
  vi.clearAllMocks();
  showReaderPage();
  registerPageActions({ renderPanel: vi.fn<() => void>(), showToast });
  viewState.rootId = 'child';
  setViewer('child');
  setAccessRole(nobody);
});

test('opens a closed document on the lock, without its text or a way in', async () => {
  await openReader(lockedDocument(reserved));
  expect(reader.layer).toHaveClass('locked');
  expect(screen.getByTestId('locked-note')).toHaveTextContent(lockedTexts.note);
  expect(screen.queryByTestId('go-on')).not.toBeInTheDocument();
  expect(screen.queryByTestId('listen')).not.toBeInTheDocument();
  expect(screen.queryByTestId('source-link')).not.toBeInTheDocument();
  expect(screen.queryByTestId('document-level')).not.toBeInTheDocument();
  expect(reader.lines).toHaveLength(0);
});

test('shows the owner what another person sees, with a way back to their own', async () => {
  setAccessRole(owner);
  viewState.rootId = 'aunt';
  await openReader(reserved);
  expect(reader.layer).toHaveClass('locked');
  expect(screen.getByTestId('locked-note')).toHaveTextContent(lockedAsText(personOf('aunt').name));
  pressPart('go-on');
  await passTime(100);
  expect(reader.layer).not.toHaveClass('locked');
  expect(screen.getByTestId('document-title')).toHaveTextContent(sampleDocument.title);
});

test('keeps open for the owner what the other person may open', async () => {
  setAccessRole(owner);
  viewState.rootId = 'grandfather';
  await openReader(reserved);
  expect(reader.layer).not.toHaveClass('locked');
});

test('changes who may open a document', async () => {
  setAccessRole(owner);
  await openReader(sampleDocument);
  setBuiltFamily({ ...sceneFamily, documents: [sampleDocument] }, { entries: [] });
  const request = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ ok: true })));
  vi.stubGlobal('fetch', request);
  await chooseLevel(documentLevelTexts.everyone);
  expect(request).not.toHaveBeenCalled();
  await chooseLevel(documentLevelTexts.reserved);
  expect(request).toHaveBeenCalledWith(
    '/api/documents/book',
    expect.objectContaining({ body: '{"isReserved":true}', method: 'PUT' }),
  );
  expect(family().documents).toMatchObject([{ access: DocumentAccess.RESERVED }]);
  expect(showToast).toHaveBeenLastCalledWith(documentLevelTexts.savedReserved);
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json({}, { status: 500 })));
  await chooseLevel(documentLevelTexts.everyone);
  expect(family().documents).toMatchObject([{ access: DocumentAccess.RESERVED }]);
  expect(screen.getByTestId('document-level')).toHaveTextContent(documentLevelTexts.reservedNote);
});
