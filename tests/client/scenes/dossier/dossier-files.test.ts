import { PDFDocument } from '@cantoo/pdf-lib';
import { beforeEach, expect, test, vi } from 'vitest';
import type { DossierFile } from '#source/client/scenes/dossier/dossier-files';
import { setViewer } from '#source/client/app/viewer';
import { dossierFile, DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import { dossierChoices, DossierReach } from '#source/client/scenes/dossier/dossier-people';
import { ORIGINS_FILE_NAME } from '#source/client/texts/document-origin-texts';
import { dossierTexts, dossierTitle } from '#source/client/texts/dossier-texts';
import { MissingSheetError } from '#source/errors/missing-sheet-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { sceneFamily } from '#tests/support/scene-family';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

const fetchFile = vi.fn<(address: string) => Promise<Response>>();
const showProgress = vi.fn<() => Promise<void>>(() => Promise.resolve());

function createdFile(format: DossierFormat): Promise<DossierFile> {
  const choice = dossierChoices('grandfather').find(({ reach }) => reach === DossierReach.PATH);
  if (choice == null) {
    throw new RangeError(format);
  }
  return dossierFile(format, { choice, name: 'Gil' }, showProgress);
}

beforeEach(() => {
  openWholePage({ family: sceneFamily });
  setViewer('child');
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('fetch', fetchFile);
  fetchFile.mockImplementation(async () => {
    await Promise.resolve();
    return new Response('picture');
  });
});

test('writes the path, the sheets, and the documents in the PDF', async () => {
  const { file } = await createdFile(DossierFormat.PDF);
  const pages = await pageTexts(new Uint8Array(await file.arrayBuffer()));
  const text = pages.join('\n');
  expect(file.name).toBe('Dossiê de Gil.pdf');
  const [opening] = pages;
  expect(opening).toContain(dossierTitle('Gil'));
  expect(text).toContain(dossierTexts.path);
  expect(text).toContain('First Gil & line');
  expect(text).toContain('Sample shelf');
  expect(text).toContain('https://www.familysearch.org/sample');
});

test('keeps the origin of each document in the details of the PDF', async () => {
  const { file } = await createdFile(DossierFormat.PDF);
  const book = await PDFDocument.load(await file.arrayBuffer());
  expect(book.getSubject()).toContain(
    'Sample book: Sample shelf. https://www.familysearch.org/sample',
  );
});

test('puts every sheet in the ZIP and counts the ones that do not open', async () => {
  fetchFile.mockResolvedValueOnce(new Response('', { status: 404 }));
  const { file, missingCount } = await createdFile(DossierFormat.ZIP);
  const text = await file.text();
  expect(missingCount).toBe(1);
  expect(text).toContain('1900 Sample book, folha 2.webp');
  expect(text).not.toContain('folha 1.webp');
  expect(text).toContain(ORIGINS_FILE_NAME);
  expect(text).toContain('Sample shelf\nhttps://www.familysearch.org/sample');
});

test('fails when no picture opens', async () => {
  fetchFile.mockRejectedValue(new TypeError('Offline.'));
  await expect(createdFile(DossierFormat.ZIP)).rejects.toBeInstanceOf(MissingSheetError);
});
