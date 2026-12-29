import { expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { attachedFileIds } from '#source/client/forms/attachments';
import {
  attachedFilesText,
  formCopy,
  tooManyFilesText,
  wrongFileKindText,
} from '#source/client/texts/forms-texts';
import { ATTACHMENTS_PATH, FILE_NAME_HEADER, wireFields } from '#source/infrastructure/wire-format';
import { controlOf, controlsMatching } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const MAXIMUM_FILE_COUNT = 5;
const REQUEST_COUNT = 4;
const SENDING_IN_MILLISECONDS = 1000;
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const picture = new File(['picture'], 'my picture.png', { type: 'image/png' });
const files = [paper, picture] as const;

function attach(...chosen: ReadonlyArray<File>): void {
  controlOf('suggestion-files').files = chosen;
  controlOf('suggestion-files').fire('change');
}

function openForm(isMotionReduced = false): void {
  startSampleControls({ isMotionReduced });
  controlOf('suggestion-button').click();
}

function sentFile(id: string, { name, size, type }: File): object {
  return {
    [wireFields.id]: id,
    [wireFields.name]: name,
    [wireFields.size]: size,
    [wireFields.kind]: type,
  };
}

function rows(): ReadonlyArray<FakeElement> {
  return controlsMatching('[data-element="suggestion-attachments"] li');
}

async function send(): Promise<void> {
  controlOf('suggestion-form').fire('submit');
  await passTime(0);
}

test('opens the file chooser', () => {
  openForm();
  const onChoose = vi.fn<() => void>();
  controlOf('suggestion-files').addEventListener('click', onChoose);
  controlOf('suggestion-attach').click();
  expect(onChoose).toHaveBeenCalledOnce();
});

test('lists each file once', () => {
  openForm();
  attach(...files);
  attach(paper);
  expect(rows()).toHaveLength(files.length);
  expect(rows().at(0)?.textContent).toContain('paper.pdf');
  expect(rows().at(0)?.animate).toHaveBeenCalledOnce();
  expect(controlOf('suggestion-files').value).toBe('');
});

test('explains the files that it refuses', () => {
  openForm();
  attach(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(controlOf('suggestion-status').textContent).toBe(wrongFileKindText('notes.txt'));
  const papers = ['1', '2', '3', '4', '5', '6'].map(
    (name) => new File([name], name, { type: 'application/pdf' }),
  );
  attach(...papers);
  expect(rows()).toHaveLength(MAXIMUM_FILE_COUNT);
  expect(controlOf('suggestion-status').textContent).toBe(
    tooManyFilesText('6', MAXIMUM_FILE_COUNT),
  );
});

test.each([{ isMotionReduced: false }, { isMotionReduced: true }])(
  'removes a file from the list',
  async ({ isMotionReduced }) => {
    openForm(isMotionReduced);
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    attach(picture, paper);
    rows().at(0)?.querySelector('button')?.fire('click');
    await passTime(0);
    expect(rows()).toHaveLength(1);
    expect(rows().at(0)?.textContent).toContain('paper.pdf');
    expect(revoke).toHaveBeenCalledOnce();
    revoke.mockRestore();
  },
);

test('sends the files before a suggestion without text', async () => {
  openForm();
  const request = stubApi(
    { body: '{"id":"one"}' },
    { body: '{"id":"two"}' },
    { body: '{"ok":true}' },
  );
  attach(...files);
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
  expect(rows()).toHaveLength(0);
});

test('sends again only the file that failed', async () => {
  openForm();
  const request = stubApi(
    { body: '{"id":"one"}' },
    { body: '{"error":"Too big"}', status: 413 },
    { body: '{"id":"two"}' },
    { body: '{"ok":true}' },
  );
  attach(...files);
  await send();
  expect(controlOf('suggestion-status').textContent).toBe('Too big');
  await send();
  expect(request).toHaveBeenCalledTimes(REQUEST_COUNT);
  expect(controlOf('suggestion-modal').hidden).toBe(true);
});

test('keeps the files when there is no connection', async () => {
  openForm();
  stubApi();
  attach(paper);
  await send();
  expect(controlOf('suggestion-status').textContent).toBe(formCopy.offline);
  expect(rows()).toHaveLength(1);
});

test('keeps a file added while the others are sent', async () => {
  openForm();
  const request = stubApi({ body: '{"id":"one"}' }, { body: '{"ok":true}' });
  attach(paper);
  controlOf('suggestion-message').value = 'A story';
  controlOf('suggestion-form').fire('submit');
  attach(picture);
  await passTime(0);
  expect(sentBody(request)).toMatchObject({ [wireFields.files]: [sentFile('one', paper)] });
  expect(rows()).toHaveLength(1);
  expect(rows().at(0)?.textContent).toContain('my picture.png');
  expect(controlOf('suggestion-message').value).toBe('');
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('leaves out a file removed while the others are sent', async () => {
  openForm(true);
  const request = stubApi(
    { body: '{"id":"one"}' },
    { body: '{"id":"two"}' },
    { body: '{"ok":true}' },
  );
  attach(...files);
  controlOf('suggestion-message').value = 'A story';
  controlOf('suggestion-form').fire('submit');
  rows().at(0)?.querySelector('button')?.fire('click');
  await passTime(0);
  expect(sentBody(request)).toMatchObject({ [wireFields.files]: [sentFile('two', picture)] });
});

test('knows a changed attachment even when the amount is the same', () => {
  openForm(true);
  attach(paper);
  const before = attachedFileIds();
  rows().at(0)?.querySelector('button')?.fire('click');
  attach(picture);
  expect(attachedFileIds()).toHaveLength(before.length);
  expect(attachedFileIds()).not.toStrictEqual(before);
});

test('keeps a file swapped for another of the same name and size while it sends', async () => {
  openForm();
  stubApi({ body: '{"ok":true,"id":"first"}' }, { body: '{"ok":true}' });
  attach(new File(['one'], 'paper.pdf', { type: 'application/pdf' }));
  controlOf('suggestion-form').fire('submit');
  rows().at(0)?.querySelector('button')?.fire('click');
  attach(new File(['two'], 'paper.pdf', { type: 'application/pdf' }));
  await passTime(SENDING_IN_MILLISECONDS);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
  expect(attachedFileIds()).toHaveLength(1);
});
