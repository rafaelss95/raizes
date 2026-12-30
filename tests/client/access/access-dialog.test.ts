import { assert, beforeEach, expect, test, vi } from 'vitest';
import { loadAccessEmails, loadVisitor } from '#source/client/access/access-client';
import { openAccessDialog } from '#source/client/access/access-dialog';
import { setFamily } from '#source/client/family/family-store';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  blockEmailText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import { copy } from '#source/copy';
import { AccessKind } from '#source/infrastructure/access-kind';
import { HttpStatus } from '#source/infrastructure/http-status';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { ControlElement } from '#tests/client/controls/fakes/control-element';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { sampleFamily } from '#tests/support/sample-family';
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

function personSelect(email: string): ControlElement {
  const select = controlMatching(`[data-access-person="${email}"]`);
  assert(select instanceof ControlElement);
  return select;
}

function choosePerson(email: string, personId: string): void {
  const select = personSelect(email);
  select.value = personId;
  select.fire('change');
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
  setFamily(sampleFamily);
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

test('links an e-mail to a person and removes the link', async () => {
  await openLoadedDialog();
  choosePerson(ADMINISTRATOR_EMAIL, 'father');
  await waitForAnswer();
  expect(statusText()).toBe(linkedPersonText(ADMINISTRATOR_EMAIL, true));
  await expect(loadVisitor()).resolves.toMatchObject({ linkedPersonId: 'father' });
  choosePerson(ADMINISTRATOR_EMAIL, '');
  await waitForAnswer();
  expect(statusText()).toBe(linkedPersonText(ADMINISTRATOR_EMAIL, false));
  await expect(loadVisitor()).resolves.toMatchObject({ linkedPersonId: null });
});

test('goes back to the saved person when the change fails or comes too soon', async () => {
  await openLoadedDialog();
  choosePerson(RELATIVE_EMAIL, 'aunt');
  choosePerson(RELATIVE_EMAIL, 'father');
  expect(personSelect(RELATIVE_EMAIL).value).toBe('');
  await waitForAnswer();
  expect(personSelect(RELATIVE_EMAIL).value).toBe('aunt');
  serveFailure();
  choosePerson(RELATIVE_EMAIL, 'father');
  await waitForAnswer();
  expect(personSelect(RELATIVE_EMAIL).value).toBe('aunt');
  expect(statusText()).toBe(accessTexts.failure);
});

test('adds an e-mail already linked to a person', async () => {
  await openLoadedDialog();
  controlOf('access-person').value = 'aunt';
  sendEmail(FRIEND_EMAIL);
  await waitForAnswer();
  const { emails } = await loadAccessEmails();
  expect(emails.find(({ email }) => email === FRIEND_EMAIL)).toMatchObject({ personId: 'aunt' });
  expect(controlOf('access-person').value).toBe('');
});

function choose(selector: string, value: string): void {
  const select = controlMatching(selector);
  assert(select instanceof ControlElement);
  select.value = value;
  select.fire('change');
}

test('adds a guest with a term, without a person', async () => {
  await openLoadedDialog();
  choose('[data-element="access-kind"]', AccessKind.GUEST);
  expect(controlOf('access-person-field').hidden).toBe(true);
  expect(controlOf('access-term-field').hidden).toBe(false);
  expect(controlOf('access-hint').textContent).toBe(accessTexts.guestNote);
  controlOf('access-term').value = '7';
  sendEmail(FRIEND_EMAIL);
  await waitForAnswer();
  const { emails } = await loadAccessEmails();
  const guest = emails.find(({ email }) => email === FRIEND_EMAIL);
  expect(guest).toMatchObject({ kind: AccessKind.GUEST, personId: null });
  expect(guest?.expiresAt).not.toBeNull();
});

test('changes who is family and for how long a guest enters', async () => {
  await openLoadedDialog();
  choose(`[data-access-kind="${RELATIVE_EMAIL}"]`, AccessKind.GUEST);
  await waitForAnswer();
  expect(statusText()).toBe(accessChangedText(RELATIVE_EMAIL, AccessKind.GUEST));
  const term = `[data-access-term="${RELATIVE_EMAIL}"]`;
  choose(term, 'kept');
  expect(controlsMatching('[aria-busy]')).toHaveLength(0);
  choose(term, '3');
  await waitForAnswer();
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({
    expiresAt: expect.any(String) as unknown,
    kind: AccessKind.GUEST,
  });
  serveFailure();
  choose(`[data-access-kind="${RELATIVE_EMAIL}"]`, AccessKind.FAMILY);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.failure);
  expect(controlsMatching(term)).toHaveLength(1);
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
