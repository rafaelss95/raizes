import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { changeAccess, linkPerson, loadAccessEmails } from '#source/client/access/access-client';
import { setAccessRole } from '#source/client/access/access-role';
import { closeWindow, openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { noop } from '#source/client/design-system/noop';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import {
  accessAnswerTexts,
  accessProfileTexts,
  adminBadgeTexts,
} from '#source/client/texts/access-role-texts';
import { accessTexts, guestNoteText } from '#source/client/texts/access-texts';
import { profileTexts } from '#source/client/texts/profile-texts';
import { isScrollLocked } from '#source/client/windows/scroll-lock';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import {
  accessWindow,
  choose,
  openAccess,
  openChoices,
  pressRow,
  serveFailure,
  startAccessPage,
  statusText,
  titleText,
} from '#tests/client/access/fakes/access-page';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { serveSlowly } from '#tests/client/access/fakes/slow-server';
import { listedOptions } from '#tests/client/support/select-presses';
import { answered, settled, settledAtOnce } from '#tests/client/windows/screen-page';
import { buttonNamed, pressAndWait, windowText } from '#tests/client/windows/served-screen';
import { roleAs } from '#tests/support/access-role';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FRIEND_EMAIL = 'friend@example.test';
const RELATIVE_ROW = new RegExp(RELATIVE_EMAIL, 'u');

function emailField(): HTMLElement {
  return screen.getByRole('textbox', { name: accessTexts.email });
}

function typeEmail(email: string): void {
  fireEvent.change(emailField(), { target: { value: email } });
}

function pressAllow(): void {
  buttonNamed(accessTexts.allow).click();
}

async function enterAsAdministrator(): Promise<void> {
  const store = memoryStore();
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await linkPerson(RELATIVE_EMAIL, 'aunt');
  await changeAccess(RELATIVE_EMAIL, { dayCount: null, profile: AccessProfile.ADMINISTRATOR });
  serveWorker(RELATIVE_EMAIL, store);
  setAccessRole(roleAs(AccessProfile.ADMINISTRATOR));
}

beforeEach(() => startAccessPage());

test('lists who has access, the administrator first, one row for each person', async () => {
  const { answers } = serveSlowly();
  await openAccess();
  expect(windowText()).toContain(accessTexts.loading);
  serveWorker(ADMINISTRATOR_EMAIL);
  const answer = await fetch('/api/access-emails', { method: 'GET' });
  const [load] = answers;
  await answered(() => load?.(answer));
  const list = screen.getByRole('list', { name: accessTexts.list });
  const rows = within(list).getAllByRole('button');
  expect(rows.map(({ textContent }) => textContent)).toStrictEqual([
    expect.stringContaining(ADMINISTRATOR_EMAIL),
    expect.stringContaining(RELATIVE_EMAIL),
  ]);
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(statusText()).toBe('');
});

test('adds an e-mail once, says so, and goes back to the list', async () => {
  await openAccess();
  await pressRow(new RegExp(accessTexts.allow, 'u'));
  expect(screen.getAllByRole('combobox', { name: accessTexts.person })).toHaveLength(1);
  typeEmail(FRIEND_EMAIL);
  settledAtOnce(pressAllow);
  expect(statusText()).toBe(accessTexts.saving);
  await answered(pressAllow);
  expect(statusText()).toBe(accessTexts.allowed);
  expect(titleText()).toBe(accessTexts.title);
  expect(windowText()).toContain(FRIEND_EMAIL);
});

test('adds an e-mail already linked to a person', async () => {
  await openAccess('new');
  await choose(accessTexts.person, /Eva do Bosque/u);
  typeEmail(FRIEND_EMAIL);
  await answered(pressAllow);
  const { emails } = await loadAccessEmails();
  expect(emails.find(({ email }) => email === FRIEND_EMAIL)).toMatchObject({ personId: 'aunt' });
});

test('adds a guest with a term, without a person', async () => {
  await openAccess('new');
  expect(windowText()).toContain(accessTexts.familyNote);
  await choose(accessTexts.profile, new RegExp(accessProfileTexts[AccessProfile.GUEST], 'u'));
  expect(screen.queryByRole('combobox', { name: accessTexts.person })).not.toBeInTheDocument();
  expect(windowText()).toContain(guestNoteText(GUEST_SESSION_IN_HOURS));
  await choose(accessTexts.term, /^7 dias/u);
  typeEmail(FRIEND_EMAIL);
  await answered(pressAllow);
  const { emails } = await loadAccessEmails();
  const guest = emails.find(({ email }) => email === FRIEND_EMAIL);
  expect(guest).toMatchObject({ personId: null, profile: AccessProfile.GUEST });
  expect(guest?.expiresAt).not.toBeNull();
});

test('keeps the text and tells the reason of a refusal', async () => {
  await openAccess('new');
  typeEmail(RELATIVE_EMAIL);
  await answered(pressAllow);
  expect(statusText()).toBe(copy.access.alreadyAllowed);
  expect(emailField()).toHaveValue(RELATIVE_EMAIL);
  expect(emailField()).toBeInvalid();
  expect(emailField()).toHaveFocus();
});

test('stays where the administrator went while an e-mail is saved', async () => {
  await openAccess('new');
  typeEmail(FRIEND_EMAIL);
  settledAtOnce(pressAllow);
  settledAtOnce(() => buttonNamed(accessTexts.back).click());
  await answered(() => screen.getByRole('button', { name: RELATIVE_ROW }).click());
  expect(titleText()).toBe(RELATIVE_EMAIL);
  await pressRow(new RegExp(accessTexts.back, 'u'));
  expect(windowText()).toContain(FRIEND_EMAIL);
});

test('gives the focus to the title inside, and to the row it left outside', async () => {
  await openAccess();
  await pressRow(RELATIVE_ROW);
  expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
  await pressRow(new RegExp(accessTexts.back, 'u'));
  expect(screen.getByRole('button', { name: RELATIVE_ROW })).toHaveFocus();
  await pressRow(new RegExp(profileTexts.title, 'u'));
  await pressRow(new RegExp(accessProfileTexts[AccessProfile.FAMILY], 'u'));
  await pressRow(new RegExp(accessTexts.back, 'u'));
  expect(titleText()).toBe(profileTexts.title);
  await pressRow(new RegExp(accessTexts.back, 'u'));
  expect(buttonNamed(profileTexts.title)).toHaveFocus();
});

test('loads the list again after a failure', async () => {
  serveFailure();
  await openAccess();
  expect(statusText()).toBe(accessAnswerTexts.failure);
  expect(windowText()).not.toContain(accessTexts.loading);
  serveWorker(ADMINISTRATOR_EMAIL);
  await pressAndWait(accessTexts.retry);
  expect(windowText()).toContain(ADMINISTRATOR_EMAIL);
});

test('reads the list again only with the button, and keeps it when the answer fails', async () => {
  const guestName = accessProfileTexts[AccessProfile.GUEST];
  await openAccess();
  await changeAccess(RELATIVE_EMAIL, { dayCount: 1, profile: AccessProfile.GUEST });
  expect(windowText()).not.toContain(guestName);
  settledAtOnce(() => buttonNamed(accessTexts.refresh).click());
  expect(statusText()).toBe(accessTexts.refreshing);
  await answered(noop);
  expect(statusText()).toBe(accessTexts.refreshed);
  expect(windowText()).toContain(guestName);
  serveFailure();
  await pressAndWait(accessTexts.refresh);
  expect(statusText()).toBe(accessAnswerTexts.failure);
  expect(windowText()).toContain(guestName);
});

test('opens once, from the menu', async () => {
  await openAccess('new');
  await answered(() => pageAction('openAccess')('log'));
  expect(titleText()).toBe(accessTexts.allow);
  await settled(() => closeWindow(WindowName.ACCESS));
  await answered(() => pageAction('openAccess')('log'));
  expect(titleText()).toBe(accessLogTexts.title);
});

test('has a name, takes the focus, and keeps the page in the same place', async () => {
  await openAccess();
  expect(accessWindow()).toHaveAccessibleName(accessTexts.title);
  await waitFor(() => expect(accessWindow()).toHaveFocus());
  expect(isScrollLocked()).toBe(false);
  await settled(() => buttonNamed(accessTexts.close).click());
  expect(openWindows().has(WindowName.ACCESS)).toBe(false);
});

test('closes only with a press that begins outside the content', async () => {
  await openAccess('new');
  const element = accessWindow();
  fireEvent.pointerDown(emailField());
  fireEvent.click(element);
  expect(accessWindow()).toBeInTheDocument();
  fireEvent.pointerDown(element);
  await settled(() => element.click());
  expect(openWindows().has(WindowName.ACCESS)).toBe(false);
});

test('keeps its keys away from the page behind it, and closes with Escape', async () => {
  await openAccess('new');
  const onKeyDown = vi.fn<(event: KeyboardEvent) => void>();
  document.addEventListener('keydown', onKeyDown);
  fireEvent.keyDown(emailField(), { key: '/' });
  expect(onKeyDown).not.toHaveBeenCalled();
  document.removeEventListener('keydown', onKeyDown);
  fireEvent.keyDown(emailField(), { key: 'Escape' });
  await waitFor(() => expect(openWindows().has(WindowName.ACCESS)).toBe(false));
});

test('opens the screen that the address names, and the list for an unknown one', async () => {
  await openAccess('new');
  expect(titleText()).toBe(accessTexts.allow);
  await settled(() => closeWindow(WindowName.ACCESS));
  await openAccess('0123456789ab');
  expect(titleText()).toBe(accessTexts.title);
  expect(openWindows().get(WindowName.ACCESS)).toBe('');
  await settled(() => showWindow(WindowName.ACCESS, 'ab0123456789'));
  expect(openWindows().get(WindowName.ACCESS)).toBe('');
});

test('keeps an answer that comes late out of a window opened again', async () => {
  const { answers } = serveSlowly();
  await openAccess();
  await settled(() => closeWindow(WindowName.ACCESS));
  serveWorker(ADMINISTRATOR_EMAIL);
  await openAccess();
  const [answerLate] = answers;
  await answered(() => answerLate?.(Response.json({ ok: false }, { status: 500 })));
  expect(statusText()).toBe('');
  expect(windowText()).toContain(ADMINISTRATOR_EMAIL);
});

test('never opens for someone who does not own the site', async () => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  serveWorker(RELATIVE_EMAIL);
  await openAccess();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(openWindows().has(WindowName.ACCESS)).toBe(false);
});

test('opens for the owner that the server knows before the page does', async () => {
  setAccessRole(roleAs(AccessProfile.FAMILY));
  await openAccess();
  expect(windowText()).toContain(ADMINISTRATOR_EMAIL);
});

test.each(['', 'new', 'log', 'profiles', 'profile-family'])(
  'gives an administrator only the form of a guest at "%s"',
  async (shown) => {
    await enterAsAdministrator();
    await openAccess(shown);
    expect(titleText()).toBe(accessTexts.allowGuest);
    expect(openWindows().get(WindowName.ACCESS)).toBe('');
    expect(screen.getAllByRole('combobox')).toStrictEqual([
      screen.getByRole('combobox', { name: accessTexts.term }),
    ]);
    expect(screen.queryByRole('button', { name: accessTexts.back })).not.toBeInTheDocument();
    expect(windowText()).not.toContain(ADMINISTRATOR_EMAIL);
    expect(windowText()).toContain(adminBadgeTexts.administrators);
  },
);

test('lets an administrator add one guest after another', async () => {
  await enterAsAdministrator();
  await openAccess();
  typeEmail(FRIEND_EMAIL);
  await answered(() => buttonNamed(accessTexts.allowGuest).click());
  expect(statusText()).toBe(accessTexts.allowed);
  expect(titleText()).toBe(accessTexts.allowGuest);
  expect(emailField()).toHaveValue('');
  typeEmail(FRIEND_EMAIL);
  await answered(() => buttonNamed(accessTexts.allowGuest).click());
  expect(statusText()).toBe(copy.access.alreadyAllowed);
  expect(emailField()).toHaveValue(FRIEND_EMAIL);
});

test('offers only the living people to an e-mail', async () => {
  await openAccess('new');
  await openChoices(accessTexts.person);
  const names = listedOptions().map(({ textContent }) => textContent);
  const [firstName] = names;
  expect(firstName).toContain(accessTexts.choosePerson);
  expect(names.join(' ')).toContain('Eva do Bosque');
  expect(names.join(' ')).not.toContain('Gil Lago');
});
