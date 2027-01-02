import { screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { setAccessRole } from '#source/client/access/access-role';
import {
  closeWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { noop } from '#source/client/design-system/noop';
import { family, setFamily } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import {
  otherRowsText,
  waitingTitle,
  weekSummaryTexts,
} from '#source/client/texts/week-summary-texts';
import { startWeekSummary } from '#source/client/week-summary/week-summary';
import { copy } from '#source/copy';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { startProfiles } from '#source/infrastructure/profile-permissions';
import { WEEK_SUMMARY_PATH } from '#source/infrastructure/wire-format';
import { answered, settled, settledAtOnce } from '#tests/client/windows/screen-page';
import {
  buttonsNamed,
  pressAndWait,
  screenActions,
  serveScreenPage,
  windowText,
} from '#tests/client/windows/served-screen';
import { memoryStore } from '#tests/support/memory-store';
import { birthEdit, entryOf } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const LAST_WEEK = '2026-12-23T12:00:00.000Z';
const NEWS_COUNT = 8;
const NEWS_PATTERN = /^News/u;
const SHOWN_COUNT = 5;

function answerWith(week: object): void {
  const serve = fetch;
  vi.stubGlobal('fetch', (path: string, options: RequestInit) =>
    path === WEEK_SUMMARY_PATH
      ? Promise.resolve(
          Response.json({
            end: '2026-12-27T12:00:00.000Z',
            ok: true,
            start: '2026-12-20T12:00:00.000Z',
            ...week,
          }),
        )
      : serve(path, options),
  );
}

async function open(): Promise<void> {
  await answered(() => pageAction('openWeekSummary')());
}

async function start(
  email = ADMINISTRATOR_EMAIL,
  store: MemoryStore = memoryStore(),
): Promise<void> {
  vi.setSystemTime(new Date('2026-12-31T12:00:00.000Z'));
  serveScreenPage(email, store);
  await settled(startWeekSummary);
}

afterEach(async () => {
  await answered(() => closeWindow(WindowName.WEEK_SUMMARY));
  vi.useRealTimers();
});

test('says when the week was quiet, and which week', async () => {
  await start();
  await open();
  expect(windowText()).toContain('De 20 de dezembro a 27 de dezembro');
  expect(windowText()).toContain(weekSummaryTexts.empty);
});

test('opens a suggestion that waits', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { autor: 'Eva', mensagem: 'A photo', pessoaNome: 'Beto' });
  await start(ADMINISTRATOR_EMAIL, store);
  const showSuggestion = vi.fn<(id: string) => void>();
  registerWindow(WindowName.SUGGESTIONS, { close: vi.fn<() => void>(), open: showSuggestion });
  await open();
  expect(windowText()).toContain(weekSummaryTexts.noneBroken);
  expect(windowText()).not.toContain(weekSummaryTexts.strange);
  await answered(() =>
    buttonsNamed(new RegExp(waitingTitle('Eva', 'Beto'), 'u'))
      .at(0)
      ?.click(),
  );
  expect(showSuggestion).toHaveBeenCalledOnce();
  expect(openWindows().has(WindowName.WEEK_SUMMARY)).toBe(false);
});

test('lists what entered, the own changes too, and folds a long list', async () => {
  const store = memoryStore();
  const entry = entryOf(1, birthEdit, { createdAt: LAST_WEEK, email: ADMINISTRATOR_EMAIL });
  store.entries.set('tree-changes', { text: JSON.stringify({ entries: [entry] }) });
  await start(ADMINISTRATOR_EMAIL, store);
  const updates = Array.from({ length: NEWS_COUNT }, (_each, index) => ({
    createdAt: LAST_WEEK,
    id: `news-${String(index)}`,
    subject: { id: 'aunt', kind: SubjectKind.PERSON },
    title: `News ${String(index)}`,
  }));
  setFamily({ ...family(), updates });
  answerWith({
    addedIds: [`tree-change-${entry.id}`, ...updates.map(({ id }) => id)],
    broken: [{ id: 'map', lastAt: LAST_WEEK, title: 'Map' }],
    strange: [{ id: 'age', lastAt: LAST_WEEK, title: 'Too young' }],
    waiting: [{ authorName: 'Eva', id: 'one', isApproved: true }],
  });
  await open();
  expect(windowText()).toContain('Too young');
  expect(windowText()).toContain(weekSummaryTexts.approved);
  expect(windowText()).toContain(otherRowsText(NEWS_COUNT + 1 - SHOWN_COUNT));
  expect(buttonsNamed(/^Map(?!a$)/u)).toHaveLength(1);
  const news = screen.getAllByText(NEWS_PATTERN);
  expect(news).toHaveLength(NEWS_COUNT);
  await answered(() => news.at(0)?.click());
  expect(screenActions.openPerson).toHaveBeenLastCalledWith('aunt');
});

test('marks that only the owner sees it, as soon as the role arrives', async () => {
  await start();
  await settled(() =>
    setAccessRole({
      branches: [],
      isSoleAdministrator: false,
      permissions: startProfiles[AccessProfile.FAMILY],
      profile: AccessProfile.FAMILY,
    }),
  );
  settledAtOnce(() => pageAction('openWeekSummary')());
  expect(windowText()).not.toContain(adminBadgeTexts.soleAdministrator);
  await answered(noop);
  expect(windowText()).toContain(adminBadgeTexts.soleAdministrator);
});

test('closes for who is not the owner', async () => {
  await start(RELATIVE_EMAIL);
  await open();
  expect(openWindows().has(WindowName.WEEK_SUMMARY)).toBe(false);
});

test('tells about a failure and tries again', async () => {
  await start();
  const serve = fetch;
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  await open();
  expect(windowText()).toContain(copy.text.failure);
  vi.stubGlobal('fetch', serve);
  await pressAndWait(suggestionsTexts.retry);
  expect(windowText()).toContain(weekSummaryTexts.empty);
});
