import { expect, test, vi } from 'vitest';
import type { MemoryStore } from '#tests/support/memory-store';
import { registerWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { family, setFamily } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import {
  otherRowsText,
  waitingTitle,
  weekSummaryTexts,
} from '#source/client/texts/week-summary-texts';
import { startWeekSummary } from '#source/client/week-summary/week-summary';
import { copy } from '#source/copy';
import { WEEK_SUMMARY_PATH } from '#source/infrastructure/wire-format';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { controlOf, controlsLike, press } from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { showTreePage, treePageActions } from '#tests/client/tree-changes/fakes/tree-page';
import { memoryStore } from '#tests/support/memory-store';
import { birthEdit, entryOf } from '#tests/support/tree-entries';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const LAST_WEEK = '2026-12-23T12:00:00.000Z';
const NEWS_COUNT = 8;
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

function bodyText(): string {
  return controlOf('week-summary-body').textContent;
}

async function open(): Promise<void> {
  pageAction('openWeekSummary')();
  await settledAnswers();
}

function start(email = ADMINISTRATOR_EMAIL, store: MemoryStore = memoryStore()): void {
  showTreePage(email, store);
  startWeekSummary();
  vi.setSystemTime(new Date('2026-12-31T12:00:00.000Z'));
}

test('says when the week was quiet, and which week', async () => {
  start();
  await open();
  expect(bodyText()).toContain('De 20 de dezembro a 27 de dezembro');
  expect(bodyText()).toContain(weekSummaryTexts.empty);
});

test('opens a suggestion that waits', async () => {
  const store = memoryStore();
  await sendSuggestion(store, { autor: 'Eva', mensagem: 'A photo', pessoaNome: 'Beto' });
  start(ADMINISTRATOR_EMAIL, store);
  const showSuggestion = vi.fn<(id: string) => void>();
  registerWindow(WindowName.SUGGESTIONS, { close: vi.fn<() => void>(), open: showSuggestion });
  await open();
  expect(bodyText()).toContain(waitingTitle('Eva', 'Beto'));
  expect(bodyText()).toContain(weekSummaryTexts.noneBroken);
  expect(bodyText()).not.toContain(weekSummaryTexts.strange);
  press({ data: { target: 'suggestions' } });
  expect(showSuggestion).toHaveBeenCalledOnce();
  expect(controlOf('week-summary-modal').hidden).toBe(true);
});

test('lists what entered, the own changes too, and folds a long list', async () => {
  const store = memoryStore();
  const entry = entryOf(1, birthEdit, { createdAt: LAST_WEEK, email: ADMINISTRATOR_EMAIL });
  store.entries.set('tree-changes', { text: JSON.stringify({ entries: [entry] }) });
  start(ADMINISTRATOR_EMAIL, store);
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
  expect(bodyText()).toContain('Too young');
  expect(controlsLike({ data: { target: 'failures' } })).toHaveLength(1);
  expect(bodyText()).toContain(weekSummaryTexts.approved);
  expect(bodyText()).toContain(otherRowsText(NEWS_COUNT + 1 - SHOWN_COUNT));
  expect(controlsLike({ data: { target: 'person' } })).toHaveLength(NEWS_COUNT + 1);
  press({ data: { targetValue: 'grandfather' } });
  expect(treePageActions.openPerson).toHaveBeenLastCalledWith('grandfather');
});

test('closes for who is not the owner', async () => {
  start(RELATIVE_EMAIL);
  await open();
  expect(controlOf('week-summary-modal').hidden).toBe(true);
});

test('tells about a failure and tries again', async () => {
  start();
  const serve = fetch;
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ error: copy.text.failure }, { status: 500 })),
  );
  await open();
  expect(bodyText()).toContain(copy.text.failure);
  vi.stubGlobal('fetch', serve);
  press({ data: { retry: anyValue } });
  await settledAnswers();
  expect(bodyText()).toContain(weekSummaryTexts.empty);
});
