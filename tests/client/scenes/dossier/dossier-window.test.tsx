import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { FileStage } from '#source/client/design-system/file-desk';
import { personOf, setFamily } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import { startDossier } from '#source/client/scenes/dossier/dossier-window';
import {
  ancestorsText,
  dossierFileName,
  dossierTexts,
  onlyText,
  pathText,
  readyWithMissingText,
} from '#source/client/texts/dossier-texts';
import { openList, pressOption } from '#tests/client/support/select-presses';
import { settled, showScreenPage } from '#tests/client/windows/screen-page';
import { sceneFamily } from '#tests/support/scene-family';

const FILE_ADDRESS = 'blob:dossier';
const createAddress = vi.fn<typeof URL.createObjectURL>();
const fetchFile = vi.fn<(address: string) => Promise<Response>>();
const revokeAddress = vi.fn<typeof URL.revokeObjectURL>();

async function openDossier(personId?: string, family: Family = sceneFamily): Promise<void> {
  setFamily(family);
  setViewer('child');
  await settled(() => pageAction('openDossier')(personId));
}

async function answerPicture(): Promise<Response> {
  await Promise.resolve();
  return new Response('picture');
}

async function choosePerson(id: string): Promise<void> {
  await openList(screen.getByRole('combobox', { name: dossierTexts.person }));
  await settled(() => pressOption(new RegExp(personOf(id).name, 'u')));
}

async function press(name: string): Promise<void> {
  await settled(() => within(zipCard()).getByRole('button', { name }).click());
}

async function pressReach(name: string): Promise<void> {
  await settled(() => screen.getByRole('radio', { name: new RegExp(`^${name}`, 'u') }).click());
}

function zipCard(): HTMLElement {
  const card = screen
    .getAllByTestId('file-card')
    .find((each) => within(each).queryByText(dossierTexts.zip.title) != null);
  expect.assert(card != null);
  return card;
}

async function waitForStage(stage: FileStage): Promise<void> {
  await waitFor(() => expect(zipCard()).toHaveAttribute('data-stage', stage));
}

beforeEach(async () => {
  showScreenPage();
  for (const mock of [createAddress, fetchFile, revokeAddress]) {
    mock.mockReset();
  }
  createAddress.mockReturnValue(FILE_ADDRESS);
  fetchFile.mockImplementation(answerPicture);
  Object.assign(URL, { createObjectURL: createAddress, revokeObjectURL: revokeAddress });
  vi.stubGlobal('fetch', fetchFile);
  await settled(startDossier);
});

afterEach(() => settled(() => closeWindow(WindowName.DOSSIER)));

test('keeps the file ready to save and forgets it with another choice', async () => {
  await openDossier('grandfather');
  await press(dossierTexts.zip.create);
  expect(within(zipCard()).getByRole('button')).toBeDisabled();
  await waitForStage(FileStage.READY);
  const save = within(zipCard()).getByRole('link', { name: dossierTexts.zip.save });
  await waitFor(() => expect(save).toHaveFocus());
  expect(save).toHaveAttribute('href', FILE_ADDRESS);
  expect(save).toHaveAttribute(
    'download',
    dossierFileName(personOf('grandfather').name, DossierFormat.ZIP),
  );
  expect(within(zipCard()).getByRole('status')).toHaveTextContent(readyWithMissingText(0));
  await pressReach(pathText('Gil', null));
  await waitForStage(FileStage.WAITING);
  expect(screen.queryByRole('link', { name: dossierTexts.zip.save })).toBeNull();
  expect(revokeAddress).toHaveBeenCalledExactlyOnceWith(FILE_ADDRESS);
});

test('offers to try again when no picture opens', async () => {
  fetchFile.mockRejectedValue(new TypeError('Offline.'));
  await openDossier('grandfather');
  await press(dossierTexts.zip.create);
  await waitForStage(FileStage.FAILED);
  expect(within(zipCard()).getByRole('status')).toHaveTextContent(dossierTexts.failure);
  fetchFile.mockImplementation(answerPicture);
  await press(dossierTexts.retry);
  await waitForStage(FileStage.READY);
});

test('fills the bar while the pictures arrive', async () => {
  const last = Promise.withResolvers<Response>();
  const [familyDocument] = sceneFamily.documents;
  expect.assert(familyDocument != null);
  const documents = sceneFamily.documents.flatMap((each) => [
    each,
    { ...each, id: `${each.id}-2` },
  ]);
  await openDossier('grandfather', { ...sceneFamily, documents });
  const sheetCount = familyDocument.sheets.length;
  for (let index = 0; index < sheetCount; index += 1) {
    fetchFile.mockImplementationOnce(answerPicture);
  }
  fetchFile.mockReturnValue(last.promise);
  await press(dossierTexts.zip.create);
  const fill = await within(zipCard()).findByTestId('file-card-fill');
  await waitFor(() => expect(fill).toHaveStyle({ transform: 'scaleX(0.5)' }));
  last.resolve(new Response('picture'));
  await waitForStage(FileStage.READY);
  expect(within(zipCard()).queryByTestId('file-card-fill')).toBeNull();
});

test('stops the file when the window closes', async () => {
  const pictures = Promise.withResolvers<Response>();
  fetchFile.mockReturnValue(pictures.promise);
  await openDossier('grandfather');
  await press(dossierTexts.zip.create);
  await waitFor(() => expect(fetchFile).toHaveBeenCalledOnce());
  await settled(() => closeWindow(WindowName.DOSSIER));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  pictures.resolve(new Response('picture'));
  await settled(() => vi.fn<() => void>()());
  expect(createAddress).not.toHaveBeenCalled();
});

test('has no pictures for a person without documents', async () => {
  await openDossier('unknown');
  expect(openWindows().get(WindowName.DOSSIER)).toBe('child');
  expect(within(zipCard()).getByRole('button')).toBeDisabled();
  expect(within(zipCard()).getByRole('status')).toHaveTextContent(dossierTexts.withoutDocuments);
  await choosePerson('grandfather');
  expect(openWindows().get(WindowName.DOSSIER)).toBe('grandfather');
  expect(within(zipCard()).getByRole('button')).toBeEnabled();
});

test('goes back to the person alone when the next person has no such choice', async () => {
  await openDossier('father');
  await pressReach(ancestorsText('Beto'));
  await choosePerson('companion');
  const alone = new RegExp(`^${onlyText(firstName('companion'))}`, 'u');
  expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(alone);
});

test('stays closed for a guest', async () => {
  await openDossier('grandfather', { ...sceneFamily, isGuest: true });
  expect(screen.queryByRole('dialog')).toBeNull();
});
