import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PageActions } from '#source/client/app/page-actions';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { ExportScreen } from '#source/client/export/export-screens';
import { startExport } from '#source/client/export/export-window';
import { setFamily } from '#source/client/family/family-store';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  ancestorCountText,
  ancestorsSentence,
  shareCopy,
  shareFileName,
} from '#source/client/texts/share-texts';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { drawOnFakeCanvases } from '#tests/client/support/drawn-canvases';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const ANCESTOR_COUNT = 4;
const WHOLE_SENTENCE = `${String(ancestorCountText(ANCESTOR_COUNT))} ${ancestorsSentence(ANCESTOR_COUNT, shareCopy.me)}`;
const canvases = { actions: drawOnFakeCanvases() };
const showNotice = vi.fn<PageActions['showNotice']>();

async function openImage(rootId = 'child'): Promise<void> {
  viewState.rootId = rootId;
  await settled(() => pageAction('openExport')(ExportScreen.IMAGE));
}

async function sendImage(share: Share): Promise<void> {
  vi.stubGlobal('navigator', { canShare: () => true, share });
  await openImage();
  const send = await screen.findByRole('button', { name: pageCopy.sendImage });
  await settled(() => send.click());
}

beforeEach(async () => {
  showScreenPage();
  showAddress('/');
  canvases.actions = drawOnFakeCanvases();
  showNotice.mockReset();
  setFamily(sceneFamily);
  setViewer('child');
  await settled(startExport);
  registerPageActions({ showNotice });
});

afterEach(() => settled(() => closeWindow(WindowName.EXPORT)));

test('draws the picture with how many people came before', async () => {
  await openImage();
  await screen.findByRole('img', { name: new RegExp(WHOLE_SENTENCE, 'u') });
  const save = screen.getByRole('link', { name: pageCopy.saveImage });
  expect(save).toHaveAttribute('download', shareFileName('ana-clara'));
  expect(screen.queryByRole('button', { name: pageCopy.sendImage })).toBeNull();
});

test('speaks of who the tree starts from', async () => {
  await openImage('companion');
  const name = new RegExp(ancestorsSentence(0, 'Fabio'), 'u');
  await expect(screen.findByRole('img', { name })).resolves.toBeVisible();
});

test('sends the picture where the device can share files', async () => {
  const share = vi.fn<Share>(() => Promise.resolve());
  await sendImage(share);
  expect(share).toHaveBeenCalledExactlyOnceWith({
    files: [expect.objectContaining({ name: shareFileName('ana-clara') })],
    text: `${WHOLE_SENTENCE}.`,
  });
  expect(showNotice).not.toHaveBeenCalled();
});

test.each([
  { error: new DOMException('The person gave up.', 'AbortError'), notices: [] },
  { error: new TypeError('The device refused.'), notices: [[shareCopy.shareFailure]] },
])('tells $notices.length notices when the sharing ends with $error.name', async (ending) => {
  await sendImage(() => Promise.reject(ending.error));
  expect(showNotice.mock.calls).toStrictEqual(ending.notices);
});

test('sends nothing without a file', async () => {
  vi.stubGlobal('navigator', { canShare: () => true });
  canvases.actions.toBlob.mockImplementation((receive) => receive(null));
  await openImage();
  await screen.findByRole('link', { name: pageCopy.saveImage });
  expect(screen.queryByRole('button', { name: pageCopy.sendImage })).toBeNull();
});

test('says when the picture is not drawn', async () => {
  canvases.actions.toDataURL.mockImplementation(() => {
    throw new TypeError('The canvas is locked.');
  });
  await openImage();
  await vi.waitFor(() => expect(openWindows().has(WindowName.EXPORT)).toBe(false));
  expect(showNotice).toHaveBeenCalledExactlyOnceWith(shareCopy.drawingFailure);
});

test('shows only the last card that was asked for', async () => {
  const waiting: BlobCallback[] = [];
  canvases.actions.toBlob.mockImplementation((receive) => {
    waiting.push(receive);
  });
  await openImage();
  await openImage('companion');
  await vi.waitFor(() => expect(waiting.at(1)).toBeDefined());
  const [older, newer] = waiting;
  await settled(() => newer?.(null));
  await settled(() => older?.(null));
  const save = await screen.findByRole('link', { name: pageCopy.saveImage });
  expect(save).toHaveAttribute('download', shareFileName('fabio'));
});

type Share = (content: ShareData) => Promise<void>;
