import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { startAlerts } from '#source/client/tree-watch/alerts-window';
import { copy } from '#source/copy';
import { settled, settledAtOnce } from '#tests/client/windows/screen-page';
import {
  answered,
  buttonsNamed,
  pressAndWait,
  screenActions,
  serveScreenPage,
  windowText,
} from '#tests/client/windows/served-screen';
import { memoryStore } from '#tests/support/memory-store';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const TITLE = 'Gil teria 120 anos & mais';
const SETTLE_NAME = `${treeWatchTexts.settle}: ${TITLE}`;
const alert = {
  foundAt: '2026-03-04T11:00:00.000Z',
  hasLivingPerson: false,
  id: 'long-life-1',
  isSettled: false,
  personIds: ['grandfather'],
  sides: [
    { kind: 'birth', subject: { id: 'grandfather', kind: 'person' }, text: '01/02/1930' },
    { kind: 'still-alive', subject: { id: 'record', kind: 'document' }, text: '' },
  ],
  title: TITLE,
};

async function open(answers: AlertAnswers, email = ADMINISTRATOR_EMAIL): Promise<void> {
  serveScreenPage(email, memoryStore());
  const served = fetch;
  vi.stubGlobal('fetch', (path: string, options: RequestInit) =>
    path.startsWith('/api/tree-alerts')
      ? Promise.resolve(answers(options.body))
      : served(path, options),
  );
  await settled(startAlerts);
  await answered(() => pageAction('openAlerts')());
}

function pressSide(value: string): void {
  settledAtOnce(() => buttonsNamed(new RegExp(value, 'u')).at(0)?.click());
}

function refusal(): Response {
  return Response.json({ error: copy.text.failure }, { status: 500 });
}

function settling(body: unknown): Response {
  const isSettled = typeof body === 'string' && body.includes('true');
  return Response.json({ alerts: [{ ...alert, isSettled }, { id: 'broken' }] });
}

function undoLast(): void {
  const [, undo] = screenActions.showNotice.mock.lastCall ?? [];
  undo?.();
}

afterEach(() => answered(() => closeWindow(WindowName.ALERTS)));

test('shows the two facts of each warning, and opens the person or the document', async () => {
  await open(settling);
  expect(windowText()).toContain(TITLE);
  expect(windowText()).toContain('01/02/1930');
  expect(windowText()).toContain(treeWatchTexts.withoutDeath);
  expect(buttonsNamed(SETTLE_NAME)).toHaveLength(1);
  pressSide(treeWatchTexts.withoutDeath);
  expect(screenActions.openDocument).toHaveBeenLastCalledWith('record');
  expect(openWindows().has(WindowName.ALERTS)).toBe(true);
  pressSide('01/02/1930');
  expect(screenActions.openPerson).toHaveBeenLastCalledWith('grandfather');
  expect(openWindows().has(WindowName.ALERTS)).toBe(false);
});

test('takes a warning out of the list, and brings it back from the notice', async () => {
  await open(settling);
  settledAtOnce(() => buttonsNamed(SETTLE_NAME).at(0)?.click());
  await pressAndWait(SETTLE_NAME);
  expect(windowText()).toContain(treeWatchTexts.empty);
  expect(windowText()).toContain(treeWatchTexts.settledTitle(1));
  expect(screenActions.showNotice).toHaveBeenCalledOnce();
  expect(screenActions.showNotice.mock.lastCall?.at(0)).toBe(treeWatchTexts.settled);
  await answered(undoLast);
  expect(screenActions.showToast).toHaveBeenLastCalledWith(treeWatchTexts.reopened);
  expect(windowText()).toContain(treeWatchTexts.hint);
});

test('says when nothing looks wrong', async () => {
  await open(() => Response.json({ alerts: [] }));
  expect(windowText()).toContain(treeWatchTexts.empty);
});

test('closes for who is not an administrator', async () => {
  await open(settling, RELATIVE_EMAIL);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('tells about a failure and tries again', async () => {
  const answer = vi.fn<AlertAnswers>(refusal);
  await open(answer);
  expect(windowText()).toContain(copy.text.failure);
  answer.mockImplementation(settling);
  await pressAndWait(suggestionsTexts.retry);
  expect(windowText()).toContain(TITLE);
  answer.mockImplementation(refusal);
  await pressAndWait(SETTLE_NAME);
  expect(screenActions.showToast).toHaveBeenLastCalledWith(copy.text.failure);
  expect(windowText()).toContain(TITLE);
});

type AlertAnswers = (body: unknown) => Response;
