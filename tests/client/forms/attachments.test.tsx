import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { attachmentStore, clearAttachments } from '#source/client/forms/attachments';
import { startSuggestionForm } from '#source/client/forms/suggestion-form';
import {
  attachedFilesText,
  attachmentCopy,
  formCopy,
  tooManyFilesText,
  wrongFileKindText,
} from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { ATTACHMENTS_PATH, FILE_NAME_HEADER, wireFields } from '#source/infrastructure/wire-format';
import {
  discard,
  isOpen,
  press,
  send,
  showFormPage,
  statusText,
  write,
} from '#tests/client/forms/fakes/form-page';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { answered } from '#tests/client/windows/screen-page';

const MAXIMUM_FILE_COUNT = 5;
const PHOTO_ADDRESS = 'blob:photo';
const REQUEST_COUNT = 4;
const SENT = '{"ok":true}';
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const picture = new File(['picture'], 'my picture.png', { type: 'image/png' });
const files = [paper, picture] as const;
const revoke = vi.fn<(address: string) => void>();

beforeEach(async () => {
  vi.stubGlobal(
    'URL',
    Object.assign(URL, { createObjectURL: () => PHOTO_ADDRESS, revokeObjectURL: revoke }),
  );
  await showFormPage(startSuggestionForm);
  await answered(() => pageAction('openSuggestion')(null));
  revoke.mockClear();
});

afterEach(() => answered(clearAttachments));

function attach(...chosen: ReadonlyArray<File>): Promise<void> {
  return answered(() => {
    fireEvent.change(fileField(), { target: { files: chosen } });
  });
}

function attachedNames(): ReadonlyArray<string> {
  return attachmentStore.current().map(({ file }) => file.name);
}

function fileField(): HTMLElement {
  return screen.getByLabelText(pageCopy.attach, { selector: 'input' });
}

async function removeFirstFile(): Promise<void> {
  const [button] = screen.getAllByRole('button', { name: attachmentCopy.remove });
  await answered(() => button?.click());
}

function sentFile(id: string, { name, size, type }: File): object {
  return {
    [wireFields.id]: id,
    [wireFields.name]: name,
    [wireFields.size]: size,
    [wireFields.kind]: type,
  };
}

test('opens the file chooser', async () => {
  const onChoose = vi.fn<() => void>();
  fileField().addEventListener('click', onChoose);
  await press(pageCopy.attach);
  expect(onChoose).toHaveBeenCalledOnce();
});

test('lists each file once, with the photo of a picture', async () => {
  await attach(...files);
  await attach(paper);
  const rows = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(rows.map(({ textContent }) => textContent)).toStrictEqual([
    'PDFpaper.pdfPDF, 1 KB',
    'my picture.pngFoto, 1 KB',
  ]);
  expect(screen.getByRole('presentation')).toHaveAttribute('src', PHOTO_ADDRESS);
});

test('explains the files that it refuses', async () => {
  await attach(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(statusText()).toBe(wrongFileKindText('notes.txt'));
  const names = ['1', '2', '3', '4', '5', '6'];
  await attach(...names.map((name) => new File([name], name, { type: 'application/pdf' })));
  expect(attachedNames()).toHaveLength(MAXIMUM_FILE_COUNT);
  expect(statusText()).toBe(tooManyFilesText('6', MAXIMUM_FILE_COUNT));
});

test('removes a file from the list', async () => {
  await attach(picture, paper);
  await removeFirstFile();
  expect(attachedNames()).toStrictEqual(['paper.pdf']);
  expect(revoke).toHaveBeenCalledExactlyOnceWith(PHOTO_ADDRESS);
});

test('sends the files before a suggestion without text', async () => {
  const request = stubApi({ body: '{"id":"one"}' }, { body: '{"id":"two"}' }, { body: SENT });
  await attach(...files);
  await send();
  expect(request).toHaveBeenNthCalledWith(files.length, ATTACHMENTS_PATH, {
    body: picture,
    headers: { [FILE_NAME_HEADER]: 'my%20picture.png', 'content-type': 'image/png' },
    method: 'POST',
  });
  expect(sentBody(request)).toMatchObject({
    [wireFields.files]: [sentFile('one', paper), sentFile('two', picture)],
    [wireFields.message]: attachedFilesText(files.length),
  });
  expect(attachedNames()).toHaveLength(0);
});

test('sends again only the file that failed', async () => {
  const request = stubApi(
    { body: '{"id":"one"}' },
    { body: '{"error":"Too big"}', status: 413 },
    { body: '{"id":"two"}' },
    { body: SENT },
  );
  await attach(...files);
  await send();
  expect(statusText()).toBe('Too big');
  await send();
  expect(request).toHaveBeenCalledTimes(REQUEST_COUNT);
  expect(sentBody(request)).toMatchObject({
    [wireFields.files]: [sentFile('one', paper), sentFile('two', picture)],
  });
  expect(isOpen(WindowName.SUGGESTION)).toBe(false);
});

test('keeps the files when there is no connection', async () => {
  stubApi();
  await attach(paper);
  await send();
  expect(statusText()).toBe(formCopy.offline);
  expect(attachedNames()).toStrictEqual(['paper.pdf']);
});

test('keeps a file added while the others are sent', async () => {
  const upload = Promise.withResolvers<Response>();
  const request = stubApi();
  request.mockReturnValueOnce(upload.promise).mockResolvedValueOnce(new Response(SENT));
  await attach(paper);
  write(pageCopy.suggestionQuestion, 'A story');
  await send();
  await attach(picture);
  await answered(() => upload.resolve(new Response('{"id":"one"}')));
  expect(sentBody(request)).toMatchObject({ [wireFields.files]: [sentFile('one', paper)] });
  expect(attachedNames()).toStrictEqual(['my picture.png']);
  expect(screen.getByRole('textbox', { name: pageCopy.suggestionQuestion })).toHaveValue('');
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
});

test('leaves out a file removed while the others are sent', async () => {
  const upload = Promise.withResolvers<Response>();
  const request = stubApi();
  request
    .mockReturnValueOnce(upload.promise)
    .mockResolvedValueOnce(new Response('{"id":"two"}'))
    .mockResolvedValueOnce(new Response(SENT));
  await attach(...files);
  write(pageCopy.suggestionQuestion, 'A story');
  await send();
  await removeFirstFile();
  await answered(() => upload.resolve(new Response('{"id":"one"}')));
  expect(sentBody(request)).toMatchObject({ [wireFields.files]: [sentFile('two', picture)] });
});

test('asks before it discards a file, and forgets it', async () => {
  await attach(paper);
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  await discard();
  await answered(() => pageAction('openSuggestion')(null));
  expect(attachedNames()).toHaveLength(0);
});

test('keeps a file swapped for another of the same name and size while it sends', async () => {
  const upload = Promise.withResolvers<Response>();
  stubApi().mockReturnValueOnce(upload.promise).mockResolvedValueOnce(new Response(SENT));
  await attach(new File(['one'], 'paper.pdf', { type: 'application/pdf' }));
  await send();
  await removeFirstFile();
  await attach(new File(['two'], 'paper.pdf', { type: 'application/pdf' }));
  await answered(() => upload.resolve(new Response('{"id":"first"}')));
  expect(isOpen(WindowName.SUGGESTION)).toBe(true);
  expect(attachedNames()).toStrictEqual(['paper.pdf']);
});
