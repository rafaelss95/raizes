import { afterEach, assert, beforeEach, expect, test, vi } from 'vitest';
import { allowEmail, loadAccessEmails, loadVisitor } from '#source/client/access/access-client';
import { openAccessDialog } from '#source/client/access/access-dialog';
import { ADMINISTRATOR_CHOICE } from '#source/client/access/access-markup';
import { personOf, setFamily } from '#source/client/family/family-store';
import {
  accessChangedText,
  accessTexts,
  administratorChangedText,
  blockedEmailText,
  blockEmailText,
  canceledCalendarText,
  guestNoteText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import { copy } from '#source/copy';
import { AccessKind } from '#source/infrastructure/access-kind';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { ControlElement } from '#tests/client/controls/fakes/control-element';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const confirmation = { role: 'alertdialog' };
const FRIEND_EMAIL = 'friend@example.test';
const MINUTE_IN_MILLISECONDS = 60_000;

function serveFailure(): void {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
}

function bodyText(): string {
  return controlOf('access-body').textContent;
}

function statusText(): string {
  return controlOf('access-status').textContent;
}

function sendEmail(email: string): void {
  controlOf('access-email').value = email;
  controlOf('access-form').requestSubmit();
}

function personSelect(): ControlElement {
  const select = controlOf('access-person');
  assert(select instanceof ControlElement);
  return select;
}

function choosePerson(personId: string): void {
  choose('access-person', personId);
}

function choose(name: string, value: string): void {
  const select = controlOf(name);
  select.value = value;
  select.fire('change');
}

function openEntry(email: string): void {
  const row = controlsLike({ data: { accessOpen: anyValue } }).find(({ textContent }) =>
    textContent.includes(email),
  );
  assert(row != null);
  row.fire('click');
}

function openForm(): void {
  press({ data: { accessAdd: anyValue } });
}

async function waitForAnswer(): Promise<void> {
  await vi.waitFor(() => {
    expect(controlsLike({ attributes: { 'aria-busy': anyValue } })).toHaveLength(0);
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

afterEach(() => {
  for (const dialog of controlsLike({ role: 'dialog' })) {
    controlLike({ data: { accessClose: anyValue }, inside: dialog }).fire('click');
  }
});

test('lists who has access, the administrator first, one row for each person', async () => {
  openAccessDialog();
  expect(bodyText()).toBe(accessTexts.loading);
  await waitForAnswer();
  const text = bodyText();
  expect(text.indexOf(ADMINISTRATOR_EMAIL)).toBeLessThan(text.indexOf(RELATIVE_EMAIL));
  expect(
    controlsLike({ data: { accessOpen: anyValue } }).map((row) => row.textContent.includes('@')),
  ).toStrictEqual([true, true]);
  expect(controlsLike({ inside: { role: 'dialog' }, role: 'combobox' })).toHaveLength(0);
  expect(statusText()).toBe('');
});

test('asks for the person once on each screen', async () => {
  await openLoadedDialog();
  openForm();
  expect(controlsLike({ data: { element: 'access-person' } })).toHaveLength(1);
  press({ data: { accessBack: anyValue } });
  openEntry(RELATIVE_EMAIL);
  expect(controlsLike({ data: { element: 'access-person' } })).toHaveLength(1);
  expect(controlsLike({ data: { element: 'access-email' } })).toHaveLength(0);
});

test('adds an e-mail, says so, and goes back to the list', async () => {
  await openLoadedDialog();
  openForm();
  sendEmail(FRIEND_EMAIL);
  sendEmail(FRIEND_EMAIL);
  expect(statusText()).toBe(accessTexts.saving);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.allowed);
  expect(bodyText()).toContain(FRIEND_EMAIL);
  expect(controlsLike({ data: { element: 'access-form' } })).toHaveLength(0);
});

test('links an e-mail to a person and removes the link', async () => {
  await openLoadedDialog();
  openEntry(RELATIVE_EMAIL);
  choosePerson('aunt');
  await waitForAnswer();
  expect(statusText()).toBe(linkedPersonText(RELATIVE_EMAIL, true));
  choosePerson('');
  await waitForAnswer();
  expect(statusText()).toBe(linkedPersonText(RELATIVE_EMAIL, false));
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({ personId: null });
});

test('asks who the administrator is only once, and offers that person to nobody else', async () => {
  await openLoadedDialog();
  openEntry(ADMINISTRATOR_EMAIL);
  expect(controlsLike({ data: { accessRemove: anyValue } })).toHaveLength(0);
  choosePerson('father');
  await waitForAnswer();
  expect(controlsLike({ inside: { role: 'dialog' }, role: 'combobox' })).toHaveLength(0);
  await expect(loadVisitor()).resolves.toMatchObject({ linkedPersonId: 'father' });
  press({ data: { accessBack: anyValue } });
  openEntry(RELATIVE_EMAIL);
  const options = controlsLike({ inside: { role: 'dialog' }, role: 'option' });
  expect(options.map((option) => option.getAttribute('value'))).toContain('aunt');
  expect(options.map((option) => option.getAttribute('value'))).not.toContain('father');
});

test('goes back to the saved person when the change fails or comes too soon', async () => {
  await openLoadedDialog();
  openEntry(RELATIVE_EMAIL);
  choosePerson('aunt');
  choosePerson('father');
  expect(personSelect().value).toBe('');
  await waitForAnswer();
  expect(personSelect().value).toBe('aunt');
  serveFailure();
  choosePerson('father');
  await waitForAnswer();
  expect(personSelect().value).toBe('aunt');
  expect(statusText()).toBe(accessTexts.failure);
});

test('adds an e-mail already linked to a person', async () => {
  await openLoadedDialog();
  openForm();
  controlOf('access-person').value = 'aunt';
  sendEmail(FRIEND_EMAIL);
  await waitForAnswer();
  const { emails } = await loadAccessEmails();
  expect(emails.find(({ email }) => email === FRIEND_EMAIL)).toMatchObject({ personId: 'aunt' });
});

test('adds a guest with a term, without a person', async () => {
  await openLoadedDialog();
  openForm();
  choose('access-kind', AccessKind.GUEST);
  expect(controlOf('access-person-field').hidden).toBe(true);
  expect(controlOf('access-term-field').hidden).toBe(false);
  expect(controlOf('access-hint').textContent).toBe(guestNoteText(GUEST_SESSION_IN_HOURS));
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
  openEntry(RELATIVE_EMAIL);
  choose('access-kind', AccessKind.GUEST);
  await waitForAnswer();
  expect(statusText()).toBe(accessChangedText(RELATIVE_EMAIL, AccessKind.GUEST));
  choose('access-term', 'kept');
  expect(controlsLike({ attributes: { 'aria-busy': anyValue } })).toHaveLength(0);
  choose('access-term', '3');
  await waitForAnswer();
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({
    expiresAt: expect.any(String) as unknown,
    kind: AccessKind.GUEST,
  });
  serveFailure();
  choose('access-kind', AccessKind.FAMILY);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.failure);
  expect(controlsLike({ data: { element: 'access-term' } })).toHaveLength(1);
});

test('gives and takes the role of administrator', async () => {
  await openLoadedDialog();
  openEntry(RELATIVE_EMAIL);
  choose('access-kind', ADMINISTRATOR_CHOICE);
  await waitForAnswer();
  expect(statusText()).toBe(copy.access.administratorNeedsPerson);
  choosePerson('aunt');
  await waitForAnswer();
  choose('access-kind', ADMINISTRATOR_CHOICE);
  await waitForAnswer();
  const { name } = personOf('aunt');
  expect(statusText()).toBe(administratorChangedText(name, true));
  expect(bodyText()).toContain(accessTexts.administratorNote);
  choose('access-kind', AccessKind.FAMILY);
  await waitForAnswer();
  expect(statusText()).toBe(administratorChangedText(name, false));
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({ isAdministrator: false, personId: 'aunt' });
});

test('keeps the text and tells the reason of a refusal', async () => {
  await openLoadedDialog();
  openForm();
  sendEmail(RELATIVE_EMAIL);
  await waitForAnswer();
  const input = controlOf('access-email');
  expect(statusText()).toBe(copy.access.alreadyAllowed);
  expect(input.value).toBe(RELATIVE_EMAIL);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(FakeElement.focused).toBe(input);
});

test('stays where the administrator went while an e-mail is saved', async () => {
  await openLoadedDialog();
  openForm();
  sendEmail(FRIEND_EMAIL);
  press({ data: { accessBack: anyValue } });
  openEntry(RELATIVE_EMAIL);
  await waitForAnswer();
  expect(controlOf('access-title').textContent).toBe(RELATIVE_EMAIL);
  press({ data: { accessBack: anyValue } });
  expect(bodyText()).toContain(FRIEND_EMAIL);
});

test('removes an e-mail only after the confirmation', async () => {
  await openLoadedDialog();
  openEntry(RELATIVE_EMAIL);
  press({ data: { accessRemove: anyValue } });
  expect(controlLike(confirmation).textContent).toContain(blockEmailText(RELATIVE_EMAIL));
  press({ data: { accessClose: anyValue }, inside: confirmation });
  expect(controlsLike(confirmation)).toHaveLength(0);
  expect(bodyText()).toContain(RELATIVE_EMAIL);
  press({ data: { accessRemove: anyValue } });
  press({ data: { element: 'access-confirm' } });
  await waitForAnswer();
  expect(statusText()).toBe(blockedEmailText(RELATIVE_EMAIL));
  expect(controlOf('access-title').textContent).toBe(accessTexts.title);
  expect(bodyText()).not.toContain(RELATIVE_EMAIL);
});

test('keeps the e-mail when the removal fails', async () => {
  await openLoadedDialog();
  openEntry(RELATIVE_EMAIL);
  press({ data: { accessRemove: anyValue } });
  serveFailure();
  press({ data: { element: 'access-confirm' } });
  press({ data: { accessRemove: anyValue } });
  expect(controlsLike(confirmation)).toHaveLength(0);
  await waitForAnswer();
  expect(statusText()).toBe(accessTexts.failure);
  expect(bodyText()).toContain(RELATIVE_EMAIL);
});

test('loads the list again after a failure', async () => {
  serveFailure();
  await openLoadedDialog();
  expect(statusText()).toBe(accessTexts.failure);
  expect(bodyText()).toBe(accessTexts.retry);
  serveWorker(ADMINISTRATOR_EMAIL);
  press({ data: { accessRetry: anyValue } });
  await waitForAnswer();
  expect(bodyText()).toContain(ADMINISTRATOR_EMAIL);
});

test('opens once and leaves the page when it closes', async () => {
  await openLoadedDialog();
  openAccessDialog();
  expect(controlsLike({ role: 'dialog' })).toHaveLength(1);
  controlOf('access-body').click();
  press({ data: { accessClose: anyValue } });
  expect(controlsLike({ role: 'dialog' })).toHaveLength(0);
});

test('closes only with a press that begins outside the content', async () => {
  await openLoadedDialog();
  openForm();
  const dialog = controlLike({ role: 'dialog' });
  controlOf('access-email').fire('pointerdown');
  dialog.fire('click');
  expect(controlsLike({ role: 'dialog' })).toHaveLength(1);
  dialog.fire('pointerdown');
  dialog.fire('click');
  expect(controlsLike({ role: 'dialog' })).toHaveLength(0);
});

test('keeps its keys away from the page behind it', async () => {
  await openLoadedDialog();
  openForm();
  controlOf('menu').hidden = false;
  const onKeyDown = vi.fn<() => void>();
  document.addEventListener('keydown', onKeyDown);
  controlOf('access-email').fire('keydown', { key: 'Escape' });
  expect(onKeyDown).not.toHaveBeenCalled();
});

test('opens the screen that the address names, and the list for an unknown one', async () => {
  openAccessDialog('new');
  await waitForAnswer();
  expect(controlOf('access-title').textContent).toBe(accessTexts.allow);
  press({ data: { accessClose: anyValue } });
  openAccessDialog('0123456789ab');
  await waitForAnswer();
  expect(controlOf('access-title').textContent).toBe(accessTexts.title);
});

test('keeps an answer that comes late out of a window opened again', async () => {
  serveFailure();
  openAccessDialog();
  press({ data: { accessClose: anyValue } });
  serveWorker(ADMINISTRATOR_EMAIL);
  await openLoadedDialog();
  expect(statusText()).toBe('');
  expect(bodyText()).toContain(ADMINISTRATOR_EMAIL);
});

test('reads the list again by itself while it is on the screen', async () => {
  await openLoadedDialog();
  await allowEmail(FRIEND_EMAIL, { dayCount: null, kind: AccessKind.FAMILY, personId: null });
  expect(bodyText()).not.toContain(FRIEND_EMAIL);
  vi.advanceTimersByTime(MINUTE_IN_MILLISECONDS);
  await vi.waitFor(() => {
    expect(bodyText()).toContain(FRIEND_EMAIL);
  });
  press({ data: { accessClose: anyValue } });
});

test('cancels the calendar link of a person, after asking', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', '/api/calendar-link', {});
  serveWorker(ADMINISTRATOR_EMAIL, store);
  showControlsPage();
  openAccessDialog();
  await vi.waitFor(() => {
    expect(bodyText()).toContain(RELATIVE_EMAIL);
  });
  openEntry(ADMINISTRATOR_EMAIL);
  expect(controlsLike({ data: { accessCalendar: anyValue } })).toHaveLength(0);
  press({ data: { accessBack: anyValue } });
  openEntry(RELATIVE_EMAIL);
  press({ data: { accessCalendar: anyValue } });
  expect(controlLike(confirmation).textContent).toContain(accessTexts.cancelCalendar);
  press({ data: { element: 'access-confirm' } });
  await vi.waitFor(() => {
    expect(statusText()).toBe(canceledCalendarText(RELATIVE_EMAIL));
  });
  expect(controlsLike({ data: { accessCalendar: anyValue } })).toHaveLength(0);
  expect([...store.entries.keys()].join(' ')).not.toContain('calendar-link:');
});
