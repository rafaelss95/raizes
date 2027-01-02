import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family, FamilyUpdate } from '#source/client/family/family-types';
import type { MemoryStore } from '#tests/support/memory-store';
import {
  closeWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { leaveRoot } from '#source/client/app/react-root';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { startNotifications } from '#source/client/notifications/notifications-window';
import { elementOf } from '#source/client/page/dom';
import { commonTexts } from '#source/client/texts/common-texts';
import { unreadBadgeText } from '#source/client/texts/controls-texts';
import {
  bellText,
  notificationsTexts,
  notificationTitle,
  readButtonText,
  treeAlertsText,
} from '#source/client/texts/notifications-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  NotificationKind,
  NOTIFICATIONS_PATH,
  TREE_CHANGES_PATH,
} from '#source/infrastructure/wire-format';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { serveSlowly } from '#tests/client/access/fakes/slow-server';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  bell,
  markButton,
  panel,
  press,
  unreadTitles,
} from '#tests/client/notifications/fakes/bell-panel';
import { FakeAppearanceObserver } from '#tests/client/scenes/fakes/fake-appearance-observer';
import {
  answered,
  settled,
  settledAtOnce,
  showScreenPage,
} from '#tests/client/windows/screen-page';
import { memoryStore } from '#tests/support/memory-store';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL, sendSuggestion } from '#tests/support/worker-calls';

const ALERT_COUNT = 3;
const CREATED_AT = '2026-03-01T12:00:00Z';
const REFRESH_TIME = 900_000;
const HOUR_IN_MILLISECONDS = 3_600_000;
const KNOWN_MARK = 'known-child';
const NEWS_COUNT = 45;
const PAGE_LENGTH = 40;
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
const places: HTMLElement[] = [];

function familyWith(news: ReadonlyArray<FamilyUpdate>): Family {
  return { ...sampleFamily, updates: news };
}

function itemCount(): number {
  return panel().getAllByRole('listitem').length;
}

async function open(): Promise<void> {
  await answered(() => pageAction('toggleNotifications')());
}

async function start(look: StartLook = {}): Promise<void> {
  const { email = RELATIVE_EMAIL, news = updates, store = await visitedStore() } = look;
  leavePlaces();
  showScreenPage();
  clock.time += HOUR_IN_MILLISECONDS;
  vi.setSystemTime(clock.time);
  showAddress('/');
  setFamily(familyWith(news));
  setViewer(null);
  serveWorker(email, store);
  registerPageActions(actions);
  places.push(elementOf('bell', HTMLElement));
  await answered(startNotifications);
}

function leavePlaces(): void {
  for (const place of places.splice(0)) {
    settledAtOnce(() => leaveRoot(place));
  }
}

async function visitedStore(): Promise<MemoryStore> {
  const store = memoryStore();
  await start({ news: [], store });
  return store;
}

async function waitForRefresh(): Promise<void> {
  await answered(() => {
    vi.setSystemTime(Date.now() + REFRESH_TIME);
    const { calls } = vi.mocked(setInterval).mock;
    const [refresh] = calls.findLast(([, delay]) => delay === REFRESH_TIME) ?? [];
    refresh?.();
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.spyOn(globalThis, 'setInterval');
  for (const action of Object.values(actions)) {
    action.mockClear();
  }
});

afterEach(async () => {
  await settled(() => closeWindow(WindowName.NOTIFICATIONS));
  leavePlaces();
  vi.useRealTimers();
});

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
  await open();
  expect(panel().getByText(treeAlertsText(ALERT_COUNT))).toBeVisible();
  await press('Two dates');
  expect(openAlerts).toHaveBeenCalledOnce();
});

test('counts the news on the bell and lists them, the newest first', async () => {
  await start();
  expect(bell()).toHaveTextContent(unreadBadgeText(updates.length));
  expect(bell()).toHaveAccessibleName(bellText(updates.length));
  expect(bell()).toHaveAttribute('data-label', bellText(updates.length));
  await open();
  expect(unreadTitles()).toStrictEqual(['A new record', 'A new clue', 'Parents', 'A new look']);
  await vi.waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
});

test.each([
  { close: (): void => bell().click(), way: 'the bell' },
  {
    close: (): void => {
      fireEvent.pointerDown(elementOf('menu-button', HTMLElement));
    },
    way: 'a press outside',
  },
  {
    close: (): void => {
      fireEvent.keyDown(document.body, { key: 'Escape' });
    },
    way: 'Escape',
  },
  {
    close: (): void => panel().getByRole('button', { name: commonTexts.close }).click(),
    way: 'its button',
  },
])('folds the panel from $way', async ({ close }) => {
  await start();
  bell().focus();
  await answered(() => bell().click());
  expect(bell()).toHaveAttribute('aria-expanded', 'true');
  expect(openWindows().has(WindowName.NOTIFICATIONS)).toBe(true);
  fireEvent.pointerDown(screen.getByRole('dialog'));
  expect(screen.getByRole('dialog')).toBeVisible();
  await settled(close);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(bell()).toHaveAttribute('aria-expanded', 'false');
  expect(openWindows().has(WindowName.NOTIFICATIONS)).toBe(false);
  await vi.waitFor(() => expect(bell()).toHaveFocus());
});

test('remembers on the server what was read, and unread again', async () => {
  const store = await visitedStore();
  await start({ store });
  await open();
  const mark = markButton('A new clue');
  mark.focus();
  await answered(() => mark.click());
  expect(unreadTitles()).toStrictEqual(['A new record', 'Parents', 'A new look']);
  expect(markButton('A new clue', true)).toHaveFocus();
  await settled(() => closeWindow(WindowName.NOTIFICATIONS));
  await start({ store });
  await open();
  expect(unreadTitles()).toStrictEqual(['A new record', 'Parents', 'A new look']);
  await press(readButtonText(true, 'A new clue'));
  expect(unreadTitles()).toHaveLength(updates.length);
  await press(pageCopy.markAllRead);
  expect(unreadTitles()).toHaveLength(0);
  expect(bell()).toHaveAccessibleName(bellText(0));
  expect(bell()).toHaveTextContent('');
  expect(panel().queryByRole('button', { name: pageCopy.markAllRead })).not.toBeInTheDocument();
});

test('keeps the place in the list when a mark changes', async () => {
  await start();
  await open();
  const place = 120;
  const body = panel().getByTestId('window-body');
  body.scrollTop = place;
  await press(readButtonText(false, 'A new clue'));
  expect(panel().getByTestId('window-body')).toBe(body);
  expect(body.scrollTop).toBe(place);
});

test('opens the person of a change and marks it as read', async () => {
  await start();
  await open();
  expect(panel().getByText('Two names')).toBeVisible();
  await press('Parents');
  expect(actions.openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await open();
  expect(unreadTitles()).not.toContain('Parents');
  expect(panel().queryByRole('button', { name: 'A new look' })).not.toBeInTheDocument();
});

test('takes the administrator to a new suggestion', async () => {
  const openSuggestions = vi.fn<(value: string) => void>();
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
  registerWindow(WindowName.SUGGESTIONS, { close: vi.fn<() => void>(), open: openSuggestions });
  await open();
  await press(notificationTitle(NotificationKind.SUGGESTION, 'Eva'));
  expect(openSuggestions).toHaveBeenCalledOnce();
});

test('puts the mark back when the server does not keep it', async () => {
  await start();
  await open();
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  await press(readButtonText(false, 'A new clue'));
  expect(unreadTitles()).toContain('A new clue');
  expect(actions.showToast).toHaveBeenCalledExactlyOnceWith(notificationsTexts.readFailure);
});

test('keeps a later mark when an earlier one fails', async () => {
  await start();
  await open();
  const { answers } = serveSlowly();
  await press(readButtonText(false, 'A new clue'));
  await press(readButtonText(false, 'Parents'));
  await answered(() => answers.shift()?.(Response.json({ ok: false }, { status: 500 })));
  expect(unreadTitles()).toStrictEqual(['A new record', 'A new clue', 'A new look']);
  await answered(() => answers.shift()?.(Response.json({ ok: true })));
  expect(unreadTitles()).toStrictEqual(['A new record', 'A new clue', 'A new look']);
});

test('sends each mark at once, and the last choice stays whatever answer comes first', async () => {
  await start();
  await open();
  const { answers, request } = serveSlowly();
  await press(readButtonText(false, 'A new clue'));
  await press(readButtonText(true, 'A new clue'));
  expect(request.mock.calls.map(([, options]) => options?.keepalive)).toStrictEqual([true, true]);
  await answered(() => answers.pop()?.(Response.json({ ok: true })));
  await answered(() => answers.pop()?.(Response.json({ ok: true })));
  expect(unreadTitles()).toContain('A new clue');
});

test('loads the older ones at the end of the list', async () => {
  const news = [...Array.from({ length: NEWS_COUNT }).keys()].map((index) => ({
    createdAt: CREATED_AT,
    id: `news-${String(index)}`,
    title: `News ${String(index)}`,
  }));
  await start({ news });
  await open();
  expect(itemCount()).toBe(PAGE_LENGTH);
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(false));
  expect(itemCount()).toBe(PAGE_LENGTH);
  settledAtOnce(() => FakeAppearanceObserver.last()?.appear(true));
  expect(itemCount()).toBe(NEWS_COUNT);
});

test('asks for news again with time and when the page comes back', async () => {
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  await start({ news: [] });
  await open();
  expect(panel().getByText(notificationsTexts.empty)).toBeVisible();
  const request = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ ok: true, readIds: [KNOWN_MARK] })),
  );
  vi.stubGlobal('fetch', request);
  fireEvent(document, new Event('visibilitychange'));
  expect(request).not.toHaveBeenCalled();
  await waitForRefresh();
  const paths = request.mock.calls.map(([path]) => path);
  expect(new Set(paths)).toStrictEqual(new Set([NOTIFICATIONS_PATH, TREE_CHANGES_PATH]));
  visibility.mockReturnValue('hidden');
  await waitForRefresh();
  expect(request).toHaveBeenCalledTimes(paths.length);
  visibility.mockReturnValue('visible');
  await answered(() => {
    fireEvent(document, new Event('visibilitychange'));
  });
  expect(request.mock.calls.length).toBeGreaterThan(paths.length);
});

test('hides from the author their own change', async () => {
  const change = { authorId: 'child', createdAt: CREATED_AT, id: 'own', title: 'My change' };
  await start({ news: [change] });
  expect(bell()).toHaveAccessibleName(bellText(1));
  setViewer('child');
  await waitForRefresh();
  expect(bell()).toHaveAccessibleName(bellText(0));
});

test('keeps the focus on the bell when its panel arrives', async () => {
  const store = await visitedStore();
  leavePlaces();
  showScreenPage();
  elementOf('notifications-button', HTMLElement).focus();
  serveWorker(RELATIVE_EMAIL, store);
  places.push(elementOf('bell', HTMLElement));
  await answered(startNotifications);
  expect(bell()).toHaveFocus();
});

test('leaves the bell of a guest as the page brought it', () => {
  showScreenPage();
  setFamily({ ...familyWith(updates), isGuest: true });
  const place = elementOf('bell', HTMLElement);
  const { innerHTML } = place;
  startNotifications();
  expect(place.innerHTML).toBe(innerHTML);
});

test('offers the summary by e-mail only while it is available', async () => {
  await start();
  await open();
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  await settled(() => closeWindow(WindowName.NOTIFICATIONS));
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ canTest: true, isAvailable: true, isOn: true })),
  );
  await open();
  expect(screen.getByRole('switch')).toBeChecked();
});

type StartLook = { email?: string; news?: ReadonlyArray<FamilyUpdate>; store?: MemoryStore };
