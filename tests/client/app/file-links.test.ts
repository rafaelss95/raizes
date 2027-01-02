import { expect, test, vi } from 'vitest';
import { messageState } from '#source/client/controls/message-state';
import { undoFromNotice } from '#source/client/controls/messages';
import { apiTexts } from '#source/client/texts/api-texts';
import { shareFileName } from '#source/client/texts/share-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { controlOf } from '#tests/client/controls/fakes/controls-page';

const FILE_NAME = 'letter.pdf';

async function pressLink(look: LinkLook = {}): Promise<Pressed> {
  const { answer = new Response('letter'), canShare = true, isInstalled = true, name = '' } = look;
  const { failures = [] } = look;
  openWholePage({ isInstalled });
  const preventDefault = vi.fn<() => void>();
  const share = vi.fn<Share>(() => Promise.resolve());
  for (const failure of failures) {
    share.mockRejectedValueOnce(failure);
  }
  vi.stubGlobal('navigator', { canShare: () => canShare, share });
  vi.stubGlobal('fetch', () => Promise.resolve(answer));
  controlOf('windows').innerHTML = '<a data-element="file-link"></a>';
  const link = controlOf('file-link');
  Object.assign(link, { download: name, href: 'blob:letter' });
  link.dataset.file = FILE_NAME;
  link.fire('click', { preventDefault });
  await vi.advanceTimersByTimeAsync(1);
  return { preventDefault, share };
}

test.each([
  { name: '', sentName: FILE_NAME },
  { name: shareFileName('ana'), sentName: shareFileName('ana') },
])('offers $sentName to the device inside the app', async ({ name, sentName }) => {
  const { preventDefault, share } = await pressLink({ name });
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(share).toHaveBeenCalledExactlyOnceWith({
    files: [expect.objectContaining({ name: sentName })],
  });
  expect(messageState.current().notice.text).toBe('');
});

test('leaves the link to the browser outside the app', async () => {
  const { preventDefault, share } = await pressLink({ isInstalled: false });
  expect(preventDefault).not.toHaveBeenCalled();
  expect(share).not.toHaveBeenCalled();
});

test.each([
  { answer: new Response('', { status: HttpStatus.NOT_FOUND }), canShare: true, name: 'is gone' },
  { answer: new Response('letter'), canShare: false, name: 'cannot be shared' },
])('tells when the file $name', async ({ answer, canShare }) => {
  const { share } = await pressLink({ answer, canShare });
  expect(share).not.toHaveBeenCalled();
  expect(messageState.current().notice.text).toBe(apiTexts.fileFailure);
});

test('offers the file again when the tap was too long ago', async () => {
  const failures = [new DOMException('', 'NotAllowedError')];
  const { share } = await pressLink({ failures });
  expect(messageState.current().notice.text).toBe(apiTexts.fileReady);
  expect(messageState.current().notice.undoLabel).toBe(apiTexts.openFile);
  share.mockClear();
  undoFromNotice();
  expect(share).toHaveBeenCalledOnce();
});

test('tells when the device refuses the file', async () => {
  await pressLink({ failures: [new DOMException('', 'DataError')] });
  expect(messageState.current().notice.text).toBe(apiTexts.fileFailure);
});

test('offers to sign in again when the session has ended', async () => {
  const answer = Object.defineProperty(new Response(''), 'type', { value: 'opaqueredirect' });
  const { share } = await pressLink({ answer });
  expect(share).not.toHaveBeenCalled();
  expect(messageState.current().notice.text).toBe(apiTexts.sessionEnded);
});

type LinkLook = {
  answer?: Response;
  canShare?: boolean;
  failures?: ReadonlyArray<Error>;
  isInstalled?: boolean;
  name?: string;
};

type Pressed = {
  preventDefault: ReturnType<typeof vi.fn<() => void>>;
  share: ReturnType<typeof vi.fn<Share>>;
};

type Share = (content: ShareData) => Promise<void>;
