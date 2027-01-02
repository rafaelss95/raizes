import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { loadAccessEmails, loadVisitor } from '#source/client/access/access-client';
import { noop } from '#source/client/design-system/noop';
import { personOf } from '#source/client/family/family-store';
import { accessLogTexts } from '#source/client/texts/access-log-texts';
import { accessAnswerTexts, accessProfileTexts } from '#source/client/texts/access-role-texts';
import {
  accessChangedText,
  accessTexts,
  blockedEmailText,
  blockEmailText,
  branchesChangedText,
  canceledCalendarText,
  linkedPersonText,
} from '#source/client/texts/access-texts';
import { copy } from '#source/copy';
import { AccessAction } from '#source/infrastructure/access-log';
import { AccessProfile } from '#source/infrastructure/access-profile';
import {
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
import { listedOptions, pressOption } from '#tests/client/support/select-presses';
import { answered, settled, settledAtOnce } from '#tests/client/windows/screen-page';
import {
  buttonNamed,
  buttonsNamed,
  pressAndWait,
  windowText,
} from '#tests/client/windows/served-screen';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendJson } from '#tests/support/worker-calls';

const ADMINISTRATOR_ROW = new RegExp(ADMINISTRATOR_EMAIL, 'u');
const AUNT = /Eva do Bosque/u;
const BACK = new RegExp(accessTexts.back, 'u');
const RELATIVE_ROW = new RegExp(RELATIVE_EMAIL, 'u');

async function openRelative(): Promise<void> {
  await openAccess();
  await pressRow(RELATIVE_ROW);
}

function personSelect(): HTMLElement {
  return screen.getByRole('combobox', { name: accessTexts.person });
}

function profileNamed(profile: AccessProfile): RegExp {
  return new RegExp(accessProfileTexts[profile], 'u');
}

beforeEach(() => startAccessPage());

test('links an e-mail to a person and removes the link', async () => {
  await openRelative();
  await choose(accessTexts.person, AUNT);
  expect(statusText()).toBe(linkedPersonText(RELATIVE_EMAIL, true));
  await choose(accessTexts.person, new RegExp(accessTexts.nobody, 'u'));
  expect(statusText()).toBe(linkedPersonText(RELATIVE_EMAIL, false));
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({ personId: null });
});

test('asks who the administrator is only once, and offers that person to nobody else', async () => {
  const { name } = personOf('father');
  await openAccess();
  await pressRow(ADMINISTRATOR_ROW);
  expect(buttonsNamed(accessTexts.block)).toHaveLength(0);
  await choose(accessTexts.person, new RegExp(name, 'u'));
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  await expect(loadVisitor()).resolves.toMatchObject({ linkedPersonId: 'father' });
  await pressRow(BACK);
  await pressRow(RELATIVE_ROW);
  await openChoices(accessTexts.person);
  const names = listedOptions().map(({ textContent }) => textContent);
  expect(names.join(' ')).toMatch(AUNT);
  expect(names.join(' ')).not.toContain(name);
});

test('goes back to the saved person when the change fails or comes too soon', async () => {
  const father = new RegExp(personOf('father').name, 'u');
  await openRelative();
  await openChoices(accessTexts.person);
  settledAtOnce(() => pressOption(AUNT));
  expect(personSelect()).toHaveTextContent(accessTexts.choosePerson);
  await answered(noop);
  expect(personSelect()).toHaveTextContent(AUNT);
  serveFailure();
  await choose(accessTexts.person, father);
  expect(personSelect()).toHaveTextContent(AUNT);
  expect(statusText()).toBe(accessAnswerTexts.failure);
});

test('changes who is family and for how long a guest enters', async () => {
  await openRelative();
  await choose(accessTexts.profile, profileNamed(AccessProfile.GUEST));
  expect(statusText()).toBe(accessChangedText(RELATIVE_EMAIL, AccessProfile.GUEST));
  expect(screen.queryByRole('combobox', { name: accessTexts.person })).not.toBeInTheDocument();
  await choose(accessTexts.term, /^3 dias/u);
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({
    expiresAt: expect.any(String) as unknown,
    profile: AccessProfile.GUEST,
  });
  serveFailure();
  await choose(accessTexts.profile, profileNamed(AccessProfile.FAMILY));
  expect(statusText()).toBe(accessAnswerTexts.failure);
  expect(screen.getByRole('combobox', { name: accessTexts.term })).toBeVisible();
});

test('gives and takes the role of administrator', async () => {
  const { name } = personOf('aunt');
  await openRelative();
  await choose(accessTexts.profile, profileNamed(AccessProfile.ADMINISTRATOR));
  expect(statusText()).toBe(copy.access.administratorNeedsPerson);
  await choose(accessTexts.person, AUNT);
  await choose(accessTexts.profile, profileNamed(AccessProfile.ADMINISTRATOR));
  expect(statusText()).toBe(accessChangedText(name, AccessProfile.ADMINISTRATOR));
  expect(screen.getByRole('group', { name: accessTexts.branches })).toBeVisible();
  await choose(accessTexts.profile, profileNamed(AccessProfile.FAMILY));
  expect(statusText()).toBe(accessChangedText(name, AccessProfile.FAMILY));
  const { emails } = await loadAccessEmails();
  expect(emails.at(-1)).toMatchObject({ personId: 'aunt', profile: AccessProfile.FAMILY });
});

test('removes an e-mail only after the confirmation', async () => {
  await openRelative();
  await pressAndWait(accessTexts.block);
  const question = screen.getByRole('alertdialog', { name: accessTexts.block });
  expect(question).toHaveTextContent(blockEmailText(RELATIVE_EMAIL));
  await waitFor(() => expect(buttonNamed(accessTexts.cancel)).toHaveFocus());
  await pressAndWait(accessTexts.cancel);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(titleText()).toBe(RELATIVE_EMAIL);
  await pressAndWait(accessTexts.block);
  await pressAndWait(accessTexts.confirm);
  expect(statusText()).toBe(blockedEmailText(RELATIVE_EMAIL));
  expect(titleText()).toBe(accessTexts.title);
  expect(buttonsNamed(RELATIVE_ROW)).toHaveLength(0);
});

test.each([
  { leave: (): void => screen.getByRole('alertdialog').click(), way: 'a press outside it' },
  {
    leave: (): void => {
      fireEvent.keyDown(buttonNamed(accessTexts.cancel), { key: 'Escape' });
    },
    way: 'Escape',
  },
])('leaves the question with $way, and keeps the window', async ({ leave }) => {
  await openRelative();
  await pressAndWait(accessTexts.block);
  await settled(leave);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(titleText()).toBe(RELATIVE_EMAIL);
});

test('keeps the e-mail when the removal fails, and asks nothing while it waits', async () => {
  await openRelative();
  await pressAndWait(accessTexts.block);
  serveFailure();
  settledAtOnce(() => buttonNamed(accessTexts.confirm).click());
  settledAtOnce(() => buttonNamed(accessTexts.block).click());
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await answered(noop);
  expect(statusText()).toBe(accessAnswerTexts.failure);
  expect(titleText()).toBe(RELATIVE_EMAIL);
});

test('cancels the calendar link of a person, after asking', async () => {
  const store = memoryStore();
  await sendJson(store, 'POST', '/api/calendar-link', {});
  serveWorker(ADMINISTRATOR_EMAIL, store);
  await openAccess();
  await pressRow(ADMINISTRATOR_ROW);
  expect(buttonsNamed(accessTexts.cancelCalendar)).toHaveLength(0);
  await pressRow(BACK);
  await pressRow(RELATIVE_ROW);
  await pressAndWait(accessTexts.cancelCalendar);
  expect(screen.getByRole('alertdialog')).toHaveTextContent(accessTexts.cancelCalendar);
  await pressAndWait(accessTexts.confirm);
  expect(statusText()).toBe(canceledCalendarText(RELATIVE_EMAIL));
  expect(buttonsNamed(accessTexts.cancelCalendar)).toHaveLength(0);
  expect([...store.entries.keys()].join(' ')).not.toContain('calendar-link:');
});

test('chooses the branches of an administrator, and the log names them', async () => {
  const entry = {
    email: RELATIVE_EMAIL,
    id: '0c0c0c0c0c0c',
    personId: 'aunt',
    profile: AccessProfile.ADMINISTRATOR,
  };
  const change = {
    action: AccessAction.BRANCHES,
    by: ADMINISTRATOR_EMAIL,
    createdAt: '2026-03-04T15:00:00.000Z',
    email: RELATIVE_EMAIL,
    value: 'lago,bosque',
  };
  const answer = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ emails: [entry], log: [change], ok: true })),
  );
  vi.stubGlobal('fetch', answer);
  await openAccess(entry.id);
  const branches = screen.getByRole('group', { name: accessTexts.branches });
  expect(within(branches).getByRole('switch', { checked: true })).toHaveAccessibleName('Bosque');
  await answered(() => within(branches).getByRole('switch', { name: 'Lago' }).click());
  expect(statusText()).toBe(branchesChangedText('Eva do Bosque', 'Lago e Bosque'));
  expect(within(branches).getByRole('switch', { name: 'Lago' })).toBeChecked();
  expect(answer).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ body: '{"branches":["lago","bosque"]}' }),
  );
  await pressRow(BACK);
  await pressAndWait(accessLogTexts.title);
  expect(windowText()).toContain('Ramos que administra: Lago e Bosque');
});
