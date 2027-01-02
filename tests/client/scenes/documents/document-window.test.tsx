import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import {
  closedWindow,
  openedWindow,
  openWindows,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { listenToFailures } from '#source/client/site-failures/failure-listener';
import { commonTexts } from '#source/client/texts/common-texts';
import { documentTexts, sheetPlaceText } from '#source/client/texts/documents-texts';
import { startScrollBlocking } from '#source/client/windows/scroll-blocking';
import { coverPage, isScrollLocked } from '#source/client/windows/scroll-lock';
import { MissingElementError } from '#source/errors/missing-element-error';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import {
  linesWith,
  openReader,
  passTime,
  pressKey,
  pressPart,
  reader,
  scrollBy,
  scrollTo,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { settledAtOnce } from '#tests/client/windows/screen-page';
import { sampleDocument } from '#tests/support/scene-family';

const openCompare = vi.fn<(value?: string) => void>();
const openPerson = vi.fn<(id: string) => void>();
const selectPerson = vi.fn<(id: string) => void>();

beforeEach(() => {
  vi.clearAllMocks();
  showReaderPage();
  registerPageActions({ openCompare, openPerson, selectPerson });
  setViewer(null);
  viewState.rootId = 'child';
  viewState.view = ViewId.CANOPY;
});

test('takes the focus, leaves the page free to scroll, and gives the focus back', async () => {
  const opener = document.createElement('button');
  document.body.append(opener);
  opener.focus();
  await openReader(sampleDocument);
  await passTime(100);
  expect(screen.getByRole('dialog', { name: sampleDocument.title })).toHaveFocus();
  expect(isScrollLocked()).toBe(false);
  await pressKey('Escape');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});

test('reads the document to the end and reads it again', async () => {
  await openReader(sampleDocument);
  expect(screen.getByTestId('document-title')).toHaveTextContent('Sample book');
  expect(screen.getByRole('img', { name: documentTexts.documentPage })).toBe(reader.canvas);
  expect(screen.queryByTestId('document-clue')).not.toBeInTheDocument();
  expect(screen.getByTestId('go-on')).toHaveTextContent(documentTexts.skip);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.READY);
  await passTime(4000);
  expect(linesWith('line-reading')).toStrictEqual([0]);
  expect(scrollTo).toHaveBeenCalledOnce();
  await passTime(30_000);
  expect(linesWith('line-read')).toStrictEqual([0, 1, 2]);
  expect(reader.isFinished).toBe(true);
  expect(screen.getByTestId('go-on')).toHaveTextContent(documentTexts.readAgain);
  pressPart('go-on');
  await passTime(1000);
  expect(reader.isFinished).toBe(false);
  expect(scrollTo).toHaveBeenLastCalledWith({ top: 0 });
});

test('offers no reading of a document without marked passages', async () => {
  await openReader({ ...sampleDocument, passages: [] });
  expect(screen.queryByTestId('go-on')).not.toBeInTheDocument();
  await passTime(30_000);
  expect(reader.isFinished).toBe(true);
  expect(screen.queryByTestId('go-on')).not.toBeInTheDocument();
});

test('tries again a document without marked passages whose picture does not open', async () => {
  const sheets = sampleDocument.sheets.map((sheet) => ({ ...sheet, file: 'broken.webp' }));
  await openReader({ ...sampleDocument, passages: [], sheets });
  await passTime(100);
  expect(screen.getByTestId('go-on')).toHaveTextContent(documentTexts.tryAgain);
});

test.each([
  { found: 'Vigario', place: sheetPlaceText(2, 2), searchText: 'vigario' },
  { found: 'Gil', place: sheetPlaceText(1, 2), searchText: 'gil' },
  { found: 'text', place: sheetPlaceText(1, 2), searchText: 'text' },
])('opens at the page of "$searchText"', async ({ found, place, searchText }) => {
  await openReader(sampleDocument, { searchText });
  await passTime(1000);
  expect(reader.sheetPlace).toBe(place);
  expect(reader.isFinished).toBe(true);
  expect(screen.getByTestId('go-on')).toHaveTextContent(documentTexts.readAgain);
  expect(scrollBy).toHaveBeenCalledOnce();
  expect(screen.getByText(found, { selector: 'mark' })).toHaveAttribute('data-closest');
});

test('compares the open document with another', async () => {
  await openReader(sampleDocument);
  pressPart('compare');
  expect(openCompare).toHaveBeenCalledWith('book');
  expect(openWindows().has(WindowName.DOCUMENT)).toBe(true);
});

test('does not compare a locked document', async () => {
  await openReader({ ...sampleDocument, access: DocumentAccess.LOCKED });
  expect(screen.queryByTestId('compare')).not.toBeInTheDocument();
});

test('opens a person from the text', async () => {
  await openReader(sampleDocument);
  settledAtOnce(() => screen.getByTestId('document-text').click());
  settledAtOnce(() => screen.getByRole('link', { name: 'Gil' }).click());
  await passTime(1000);
  expect(openPerson).toHaveBeenCalledWith('grandfather');
  expect(selectPerson).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('tells when a picture does not open and tries again', async () => {
  const tell = vi.fn<(failure: unknown) => void>();
  listenToFailures(tell);
  const sheets = sampleDocument.sheets.map((sheet) => ({ ...sheet, file: 'broken.webp' }));
  await openReader({ ...sampleDocument, isClue: true, sheets });
  await passTime(100);
  expect(tell).not.toHaveBeenCalled();
  expect(screen.getByTestId('document-status')).toHaveTextContent(documentTexts.failure);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.BROKEN);
  expect(screen.getByTestId('document-clue')).toBeVisible();
  pressPart('go-on');
  expect(screen.getByTestId('document-status')).toHaveTextContent(documentTexts.opening);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.WAITING);
  await pressKey('Escape');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('asks for the picture at the tap, without waiting for the window to be painted', async () => {
  const decode = vi.spyOn(FakeImage.prototype, 'decode');
  vi.stubGlobal('requestAnimationFrame', vi.fn<() => number>());
  await openReader(sampleDocument);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.WAITING);
  expect(decode).toHaveBeenCalledOnce();
});

test('asks for no picture of a locked document', async () => {
  const decode = vi.spyOn(FakeImage.prototype, 'decode');
  await openReader({ ...sampleDocument, access: DocumentAccess.LOCKED });
  expect(decode).not.toHaveBeenCalled();
});

test('shows that it is loading only when the picture takes long', async () => {
  vi.spyOn(FakeImage.prototype, 'decode').mockReturnValue(Promise.withResolvers<void>().promise);
  await openReader(sampleDocument);
  await passTime(100);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.WAITING);
  await passTime(300);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.LOADING);
});

test('tells when a later sheet does not open', async () => {
  vi.spyOn(FakeImage.prototype, 'decode')
    .mockResolvedValueOnce()
    .mockRejectedValueOnce(new MissingElementError('picture'));
  await openReader(sampleDocument);
  await passTime(100);
  expect(screen.getByTestId('document-status')).toHaveTextContent(documentTexts.failure);
  pressPart('go-on');
  await passTime(100);
  expect(reader.layer).toHaveAttribute('data-picture', PictureState.READY);
});

test('ignores the pictures of an earlier opening', async () => {
  const older = Promise.withResolvers<void>();
  vi.spyOn(FakeImage.prototype, 'decode').mockReturnValueOnce(older.promise);
  await openReader(sampleDocument);
  await passTime(50);
  settledAtOnce(() => pageAction('openDocument')('book'));
  await passTime(50);
  expect(screen.getByTestId('document-status')).toBeEmptyDOMElement();
  older.reject(new MissingElementError('picture'));
  await passTime(50);
  expect(screen.getByTestId('document-status')).toBeEmptyDOMElement();
  expect(screen.getByTestId('go-on')).toHaveTextContent(documentTexts.skip);
});

test('keeps the focus in the document that takes the place of another opening', async () => {
  await openReader(sampleDocument);
  await passTime(100);
  screen.getByTestId('go-on').focus();
  settledAtOnce(() => pageAction('openDocument')('book'));
  await passTime(100);
  expect(screen.getByRole('dialog')).toHaveFocus();
});

test('leaves Escape to the window that covers the document', async () => {
  await openReader(sampleDocument);
  settledAtOnce(() => openedWindow(WindowName.CORRECTION));
  await pressKey('Escape');
  expect(openWindows().has(WindowName.DOCUMENT)).toBe(true);
  settledAtOnce(() => closedWindow(WindowName.CORRECTION));
  await pressKey('Escape');
  expect(openWindows().has(WindowName.DOCUMENT)).toBe(false);
});

test('ignores a document that does not exist', async () => {
  await openReader(sampleDocument);
  fireEvent.click(screen.getByRole('button', { name: commonTexts.close }));
  await passTime(500);
  settledAtOnce(() => pageAction('openDocument')('nothing'));
  await passTime(100);
  expect(openWindows().has(WindowName.DOCUMENT)).toBe(false);
});

test('scrolls the text over an open window that holds the page', async () => {
  await openReader(sampleDocument);
  startScrollBlocking();
  coverPage(1);
  const text = screen.getByTestId('document-text');
  text.style.overflowY = 'auto';
  vi.spyOn(text, 'clientHeight', 'get').mockReturnValue(300);
  vi.spyOn(text, 'scrollHeight', 'get').mockReturnValue(900);
  expect(fireEvent.wheel(text, { deltaY: 10 })).toBe(true);
  expect(fireEvent.wheel(document.body, { deltaY: 10 })).toBe(false);
  coverPage(0);
});
