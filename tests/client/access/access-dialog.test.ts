import { beforeEach, expect, test, vi } from 'vitest';
import { openAccessDialog } from '#source/client/access/access-dialog';
import { accessTexts, blockedEmailText, blockEmailText } from '#source/client/texts/access-texts';
import { copy } from '#source/copy';
import { HttpStatus } from '#source/infrastructure/http-status';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const CONFIRMATION = '[role="alertdialog"]';
const FRIEND_EMAIL = 'friend@example.test';

function serveFailure(): void {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
}

function listText(): string {
  return controlOf('access-emails').textContent;
}

function statusText(): string {
  return controlOf('access-status').textContent;
}

function press(selector: string): void {
  controlMatching(selector).fire('click');
}

function sendEmail(email: string): void {
  controlOf('access-email').value = email;
  controlOf('access-form').requestSubmit();
}

async function waitForAnswer(): Promise<void> {
  await vi.waitFor(() => {
    expect(controlsMatching('[aria-busy]')).toHaveLength(0);
  });
}

async function openLoadedDialog(): Promise<void> {
  openAccessDialog();
  await waitForAnswer();
}

beforeEach(() => {
  showControlsPage();
  serveWorker(ADMINISTRATOR_EMAIL);
});

test('lists who has access, the administrator first and without a button', async () => {
  openAccessDialog();
  expect(statusText()).toBe(accessTexts.loading);
  await waitForAnswer();
  const text = listText();
  expect(text.indexOf(ADMINISTRATOR_EMAIL)).toBeLessThan(text.indexOf(RELATIVE_EMAIL));
  expect(
    controlsMatching('[data-access-remove]').map(({ dataset }) => dataset.accessRemove),
  ).toStrictEqual([RELATIVE_EMAIL]);
  expect(statusText()).toBe('');
});

test('adds an e-mail and says so', async () => {
  await openLoadedDialog();
  sendEmail(FRIEND_EMAIL);
  sendEmail(FRIEND_EMAIL);
  expect(statusText()).toBe(accessTexts.saving);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.allowed);
  expect(listText()).toContain(FRIEND_EMAIL);
  expect(controlOf('access-email').value).toBe('');
});

test('keeps the text and tells the reason of a refusal', async () => {
  await openLoadedDialog();
  sendEmail(RELATIVE_EMAIL);
  await waitForAnswer();
  const input = controlOf('access-email');
  expect(statusText()).toBe(copy.access.alreadyAllowed);
  expect(input.value).toBe(RELATIVE_EMAIL);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(FakeElement.focused).toBe(input);
});

test('keeps what is typed while an e-mail is saved', async () => {
  await openLoadedDialog();
  sendEmail(FRIEND_EMAIL);
  controlOf('access-email').value = 'another';
  await waitForAnswer();
  expect(listText()).toContain(FRIEND_EMAIL);
  expect(controlOf('access-email').value).toBe('another');
});

test('loads the whole list after an addition when it had failed to load', async () => {
  serveFailure();
  await openLoadedDialog();
  serveWorker(ADMINISTRATOR_EMAIL);
  sendEmail(FRIEND_EMAIL);
  await waitForAnswer();
  expect(listText()).toContain(ADMINISTRATOR_EMAIL);
  expect(listText()).toContain(FRIEND_EMAIL);
  expect(statusText()).toBe(accessTexts.allowed);
});

test('keeps the failure when the list does not load after an addition', async () => {
  serveFailure();
  await openLoadedDialog();
  const refused = new Response('', { status: HttpStatus.FORBIDDEN });
  const request = vi.fn<typeof fetch>().mockResolvedValue(refused);
  vi.stubGlobal('fetch', request.mockResolvedValueOnce(new Response('{}')));
  sendEmail(FRIEND_EMAIL);
  await waitForAnswer();
  expect(statusText()).not.toBe(accessTexts.allowed);
  expect(listText()).toBe(accessTexts.retry);
});

test('removes an e-mail only after the confirmation', async () => {
  await openLoadedDialog();
  press(`[data-access-remove="${RELATIVE_EMAIL}"]`);
  expect(controlMatching(CONFIRMATION).textContent).toContain(blockEmailText(RELATIVE_EMAIL));
  press(`${CONFIRMATION} [data-access-close]`);
  expect(controlsMatching(CONFIRMATION)).toHaveLength(0);
  expect(listText()).toContain(RELATIVE_EMAIL);
  press(`[data-access-remove="${RELATIVE_EMAIL}"]`);
  press('[data-element="access-confirm"]');
  await waitForAnswer();
  expect(statusText()).toBe(blockedEmailText(RELATIVE_EMAIL));
  expect(listText()).not.toContain(RELATIVE_EMAIL);
});

test('keeps the e-mail when the removal fails', async () => {
  await openLoadedDialog();
  press(`[data-access-remove="${RELATIVE_EMAIL}"]`);
  serveFailure();
  press('[data-element="access-confirm"]');
  press(`[data-access-remove="${RELATIVE_EMAIL}"]`);
  expect(controlsMatching(CONFIRMATION)).toHaveLength(0);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.failure);
  expect(listText()).toContain(RELATIVE_EMAIL);
});

test('loads the list again after a failure', async () => {
  serveFailure();
  await openLoadedDialog();
  expect(statusText()).toBe(accessTexts.failure);
  expect(listText()).toBe(accessTexts.retry);
  serveWorker(ADMINISTRATOR_EMAIL);
  press('[data-element="access-emails"] button');
  await waitForAnswer();
  expect(listText()).toContain(ADMINISTRATOR_EMAIL);
});

test('opens once and leaves the page when it closes', async () => {
  await openLoadedDialog();
  openAccessDialog();
  expect(controlsMatching('dialog')).toHaveLength(1);
  controlOf('access-emails').click();
  press('[data-access-close]');
  expect(controlsMatching('dialog')).toHaveLength(0);
});

test('closes only with a press that begins outside the content', async () => {
  await openLoadedDialog();
  const dialog = controlMatching('dialog');
  controlOf('access-email').fire('pointerdown');
  dialog.fire('click');
  expect(controlsMatching('dialog')).toHaveLength(1);
  dialog.fire('pointerdown');
  dialog.fire('click');
  expect(controlsMatching('dialog')).toHaveLength(0);
});

test('keeps its keys away from the page behind it', async () => {
  await openLoadedDialog();
  controlOf('menu').hidden = false;
  const onKeyDown = vi.fn<() => void>();
  document.addEventListener('keydown', onKeyDown);
  controlOf('access-email').fire('keydown', { key: 'Escape' });
  expect(onKeyDown).not.toHaveBeenCalled();
});
