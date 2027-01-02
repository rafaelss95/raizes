import type { Mock } from 'vitest';
import { expect, test, vi } from 'vitest';
import type { Family, FamilyUpdate } from '#source/client/family/family-types';
import type { MemoryStore } from '#tests/support/memory-store';
import { textAt } from '#source/client/app/api-client';
import { registerWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { startNotifications } from '#source/client/notifications/notifications-window';
import {
  bellText,
  notificationsTexts,
  notificationTitle,
  treeAlertsText,
} from '#source/client/texts/notifications-texts';
import {
  NotificationKind,
  NOTIFICATIONS_PATH,
  TREE_CHANGES_PATH,
} from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlOf,
  controlsLike,
  pageRoot,
  press,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import {
  ADMINISTRATOR_EMAIL,
  RELATIVE_EMAIL,
  sendSuggestion,
  storedRecord,
} from '#tests/support/worker-calls';

const ALERT_COUNT = 3;
const CREATED_AT = '2026-03-01T12:00:00Z';
const REFRESH_TIME = 900_000;
const HOUR_IN_MILLISECONDS = 3_600_000;
const KNOWN_MARK = 'known-child';
const NEWS_COUNT = 45;
const PAGE_LENGTH = 30;
const SECOND_IN_MILLISECONDS = 1000;
const clock = { time: Date.parse('2026-03-05T00:00:00Z') };
const actions = {
  openPerson: vi.fn<(id: string) => void>(),
  showToast: vi.fn<(text: string) => void>(),
};
const updates = [
  {
    createdAt: CREATED_AT,
    id: 'record',
    subject: { id: 'book', kind: SubjectKind.DOCUMENT },
    title: 'A new record',
  },
  {
    createdAt: CREATED_AT,
    id: 'clue',
    subject: { id: 'inside', kind: SubjectKind.HYPOTHESIS },
    title: 'A new clue',
  },
  {
    createdAt: CREATED_AT,
    detail: 'Two names',
    id: 'parents',
    subject: { id: 'aunt', kind: SubjectKind.PERSON },
    title: 'Parents',
  },
  { createdAt: 'soon', id: 'plain', title: 'A new look' },
];

function familyWith(news: ReadonlyArray<FamilyUpdate>): Family {
  return { ...sampleFamily, updates: news };
}

function open(): void {
  pageAction('toggleNotifications')();
}

function serveSlowly(): SlowServer {
  const answers: ((response: Response) => void)[] = [];
  const request = vi.fn<typeof fetch>(
    () =>
      new Promise<Response>((resolve) => {
        answers.push(resolve);
      }),
  );
  vi.stubGlobal('fetch', request);
  return { answers, request };
}

async function start(look: StartLook = {}): Promise<void> {
  const { email = RELATIVE_EMAIL, news = updates, store = await visitedStore() } = look;
  showControlsPage();
  clock.time += HOUR_IN_MILLISECONDS;
  vi.setSystemTime(clock.time);
  showAddress('');
  setFamily(familyWith(news));
  setViewer(null);
  serveWorker(email, store);
  registerPageActions(actions);
  startNotifications();
  await settledAnswers();
}

function unreadIds(): ReadonlyArray<string> {
  return controlsLike({ data: { mark: anyValue }, inside: { data: { read: 'false' } } }).flatMap(
    ({ dataset }) => dataset.mark ?? [],
  );
}

async function visitedStore(): Promise<MemoryStore> {
  const store = memoryStore();
  await start({ news: [], store });
  return store;
}

test('tells what the daily check found, and opens the warnings', async () => {
  const openAlerts = vi.fn<(value: string) => void>();
  await start({ news: [] });
  registerWindow(WindowName.ALERTS, { close: vi.fn<() => void>(), open: openAlerts });
  const treeAlerts = [
    { count: 1, createdAt: CREATED_AT, id: 'one-day', title: 'Two dates' },
    { count: ALERT_COUNT, createdAt: CREATED_AT, id: 'other-day', title: 'Many dates' },
  ];
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ notifications: [], now: CREATED_AT, readIds: [], treeAlerts })),
  );
  open();
  await settledAnswers();
  const text = controlOf('notifications-body').textContent;
  expect(text).toContain('Two dates');
  expect(text).toContain(treeAlertsText(ALERT_COUNT));
  press({ data: { openNotification: 'one-day' } });
  expect(openAlerts).toHaveBeenCalledOnce();
});

test('counts the news on the bell and lists them, the newest first', async () => {
  await start();
  expect(controlOf('notifications-badge').textContent).toBe(String(updates.length));
  expect(controlOf('notifications-button').dataset.label).toBe(bellText(updates.length));
  open();
  expect(controlOf('notifications-panel').hidden).toBe(false);
  expect(unreadIds()).toStrictEqual(['record', 'clue', 'parents', 'plain']);
});

test('drops the panel from the bell and folds it from the bell, outside, or Escape', async () => {
  await start();
  const panel = controlOf('notifications-panel');
  open();
  expect(controlOf('notifications-button').getAttribute('aria-expanded')).toBe('true');
  controlOf('notifications-body').fire('pointerdown');
  expect(panel.hidden).toBe(false);
  open();
  expect(panel.hidden).toBe(true);
  expect(controlOf('notifications-button').getAttribute('aria-expanded')).toBe('false');
  open();
  controlOf('menu-button').fire('pointerdown');
  expect(panel.hidden).toBe(true);
  open();
  pageRoot().fire('keydown', { key: 'Escape' });
  expect(panel.hidden).toBe(true);
  expect(controlOf('notifications-button').getAttribute('aria-expanded')).toBe('false');
});

test('remembers on the server what was read, and unread again', async () => {
  const store = await visitedStore();
  await start({ store });
  open();
  press({ data: { mark: 'clue' } });
  expect(unreadIds()).toStrictEqual(['record', 'parents', 'plain']);
  expect(FakeElement.focused?.dataset.mark).toBe('clue');
  await settledAnswers();
  await start({ store });
  open();
  expect(unreadIds()).toStrictEqual(['record', 'parents', 'plain']);
  press({ data: { mark: 'clue' } });
  await settledAnswers();
  expect(unreadIds()).toHaveLength(updates.length);
  press({ data: { element: 'notifications-read-all' } });
  await settledAnswers();
  expect(unreadIds()).toHaveLength(0);
  expect(controlOf('notifications-badge').hidden).toBe(true);
  expect(controlOf('notifications-read-all').hidden).toBe(true);
});

test('keeps the place in the list when a mark changes', async () => {
  await start();
  open();
  const place = 120;
  controlOf('notifications-body').scrollTop = place;
  press({ data: { mark: 'clue' } });
  expect(controlOf('notifications-body').scrollTop).toBe(place);
  await settledAnswers();
});

test('opens the person of a change and marks it as read', async () => {
  await start();
  open();
  press({ data: { openNotification: 'parents' } });
  expect(actions.openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  expect(controlOf('notifications-panel').hidden).toBe(true);
  open();
  expect(unreadIds()).not.toContain('parents');
  press({ data: { openNotification: 'parents' } });
  expect(controlsLike({ data: { openNotification: 'plain' } })).toHaveLength(0);
  await settledAnswers();
});

test('takes the administrator to a new suggestion', async () => {
  const openWindow = vi.fn<(id: string) => void>();
  registerWindow(WindowName.SUGGESTIONS, { close: vi.fn<() => void>(), open: openWindow });
  const store = await visitedStore();
  await sendSuggestion(store, {
    acao: 'informacao',
    autor: 'Eva',
    mensagem: 'A new photo.',
    pessoaId: 'aunt',
    pessoaNome: 'Eva do Bosque',
    tipo: 'pessoa',
  });
  await start({ email: ADMINISTRATOR_EMAIL, news: [], store });
  open();
  expect(controlOf('notifications-body').textContent).toContain(
    notificationTitle(NotificationKind.SUGGESTION, 'Eva'),
  );
  press({ data: { openNotification: anyValue } });
  const id = textAt(storedRecord(store, 'A new photo.'), 'id');
  expect(openWindow).toHaveBeenCalledExactlyOnceWith(id);
});

test('puts the mark back when the server does not keep it', async () => {
  await start();
  open();
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  press({ data: { mark: 'clue' } });
  await settledAnswers();
  expect(unreadIds()).toContain('clue');
  expect(actions.showToast).toHaveBeenCalledExactlyOnceWith(notificationsTexts.readFailure);
});

test('keeps a later mark when an earlier one fails', async () => {
  await start();
  open();
  const { answers } = serveSlowly();
  press({ data: { mark: 'clue' } });
  press({ data: { mark: 'parents' } });
  await settledAnswers();
  answers.shift()?.(Response.json({ ok: false }, { status: 500 }));
  await settledAnswers();
  expect(unreadIds()).toStrictEqual(['record', 'clue', 'plain']);
  answers.shift()?.(Response.json({ ok: true }));
  await settledAnswers();
  expect(unreadIds()).toStrictEqual(['record', 'clue', 'plain']);
});

test('sends each mark at once, and the last choice stays whatever answer comes first', async () => {
  await start();
  open();
  const { answers, request } = serveSlowly();
  press({ data: { mark: 'clue' } });
  press({ data: { mark: 'clue' } });
  expect(request.mock.calls.map(([, options]) => options?.keepalive)).toStrictEqual([true, true]);
  answers.pop()?.(Response.json({ ok: true }));
  await settledAnswers();
  answers.pop()?.(Response.json({ ok: true }));
  await settledAnswers();
  expect(unreadIds()).toContain('clue');
});

test('counts the moment of a choice by the clock of the server', async () => {
  await start();
  const serverTime = Date.now() + SECOND_IN_MILLISECONDS;
  clock.time += HOUR_IN_MILLISECONDS;
  vi.stubGlobal('fetch', () =>
    Promise.resolve(
      Response.json({ now: new Date(serverTime).toISOString(), ok: true, readIds: [KNOWN_MARK] }),
    ),
  );
  vi.setSystemTime(clock.time);
  open();
  await settledAnswers();
  const { answers, request } = serveSlowly();
  press({ data: { mark: 'clue' } });
  const moment = new Date(serverTime).toISOString();
  const bodies = request.mock.calls.map(([, options]) => options?.body);
  expect(bodies).toStrictEqual([JSON.stringify({ id: 'clue', isRead: true, markedAt: moment })]);
  answers.pop()?.(Response.json({ ok: true }));
  await settledAnswers();
});

test('waits for the clock of the server before the first choice', async () => {
  vi.resetModules();
  const store = await import('#source/client/notifications/notification-store');
  const serverTime = Date.now() + HOUR_IN_MILLISECONDS;
  const { answers, request } = serveSlowly();
  const saved = store.markRead('clue', true);
  expect(request).toHaveBeenCalledOnce();
  answers.pop()?.(Response.json({ now: new Date(serverTime).toISOString(), ok: true }));
  await settledAnswers();
  const moment = new Date(serverTime).toISOString();
  const [, [, options] = []] = request.mock.calls;
  expect(options?.body).toBe(JSON.stringify({ id: 'clue', isRead: true, markedAt: moment }));
  answers.pop()?.(Response.json({ ok: true }));
  await expect(saved).resolves.toBe(true);
});

test('keeps the newest list when an older answer comes last', async () => {
  vi.resetModules();
  const { setFamily: setFreshFamily } = await import('#source/client/family/family-store');
  setFreshFamily(familyWith(updates));
  const store = await import('#source/client/notifications/notification-store');
  const { answers } = serveSlowly();
  const loads = [store.refreshNotifications(), store.refreshNotifications()];
  const [older, newer] = answers.splice(0);
  const now = new Date().toISOString();
  newer?.(Response.json({ now, ok: true, readIds: ['clue'] }));
  await settledAnswers();
  const unread = store.unreadCount();
  older?.(Response.json({ now, ok: true, readIds: [] }));
  await Promise.all(loads);
  expect(store.unreadCount()).toBe(unread);
});

test('uses the clock of another load when the last one fails', async () => {
  vi.resetModules();
  const store = await import('#source/client/notifications/notification-store');
  const { answers, request } = serveSlowly();
  const loads = [store.refreshNotifications(), store.refreshNotifications()];
  const saved = store.markRead('clue', true);
  const [first, second] = answers.splice(0);
  first?.(Response.json({ now: new Date().toISOString(), ok: true }));
  await settledAnswers();
  second?.(new Response(null, { status: 500 }));
  await expect(Promise.all(loads)).resolves.toStrictEqual([true, false]);
  await settledAnswers();
  expect(request).toHaveBeenCalledTimes(loads.length + 1);
  answers.pop()?.(Response.json({ ok: true }));
  await expect(saved).resolves.toBe(true);
});

test('loads the older ones at the end of the list', async () => {
  const news = [...Array.from({ length: NEWS_COUNT }).keys()].map((index) => ({
    createdAt: CREATED_AT,
    id: `news-${String(index)}`,
    title: `News ${String(index)}`,
  }));
  await start({ news });
  open();
  expect(controlsLike({ data: { read: anyValue } })).toHaveLength(PAGE_LENGTH);
  FakeAppearanceObserver.last()?.appear(false);
  expect(controlsLike({ data: { read: anyValue } })).toHaveLength(PAGE_LENGTH);
  FakeAppearanceObserver.last()?.appear(true);
  expect(controlsLike({ data: { read: anyValue } })).toHaveLength(NEWS_COUNT);
});

test('asks for news again with time and when the page comes back', async () => {
  await start({ news: [] });
  open();
  expect(controlOf('notifications-body').textContent).toContain(notificationsTexts.empty);
  const request = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ ok: true, readIds: [KNOWN_MARK] })),
  );
  vi.stubGlobal('fetch', request);
  pageRoot().fire('visibilitychange');
  expect(request).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(REFRESH_TIME);
  const paths = request.mock.calls.map(([path]) => path);
  expect(paths).toStrictEqual([NOTIFICATIONS_PATH, TREE_CHANGES_PATH]);
  Object.assign(document, { visibilityState: 'hidden' });
  await vi.advanceTimersByTimeAsync(REFRESH_TIME);
  expect(request).toHaveBeenCalledTimes(paths.length);
  Object.assign(document, { visibilityState: 'visible' });
  pageRoot().fire('visibilitychange');
  expect(request.mock.calls.length).toBeGreaterThan(paths.length);
});

test('hides from the author their own change', async () => {
  const change = { authorId: 'child', createdAt: CREATED_AT, id: 'own', title: 'My change' };
  await start({ news: [change] });
  expect(controlOf('notifications-badge').hidden).toBe(false);
  setViewer('child');
  await vi.advanceTimersByTimeAsync(REFRESH_TIME);
  await settledAnswers();
  expect(controlOf('notifications-badge').hidden).toBe(true);
  expect(pageAction('openPerson')).toBeDefined();
});

type SlowServer = { answers: ((response: Response) => void)[]; request: Mock<typeof fetch> };

type StartLook = { email?: string; news?: ReadonlyArray<FamilyUpdate>; store?: MemoryStore };
