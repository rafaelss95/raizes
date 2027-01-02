import { expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { MemoryStore } from '#tests/support/memory-store';
import { pageAction } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { bellStore, readEverything } from '#source/client/notifications/bell-store';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';
import { toggleBud } from '#source/client/tree/canopy';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { openWholePage, personIdsIn } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { sceneFamily } from '#tests/support/scene-family';
import { RELATIVE_EMAIL } from '#tests/support/worker-calls';

const LATER_IN_MILLISECONDS = 120_000;
const NEWCOMER = 'grandfather';
const clock = { time: Date.parse('2026-03-05T00:00:00Z') };
const SIBLINGS_BUD = 'siblings:child';
const badge = { part: 'newcomer-badge' };

function familyBefore(newcomer = NEWCOMER): Family {
  const people = sceneFamily.people.filter(({ id }) => id !== newcomer);
  return { ...sceneFamily, documents: [], people };
}

function familyWithNews(...ids: ReadonlyArray<string>): Family {
  const createdAt = '2026-03-01T12:00:00Z';
  return { ...sceneFamily, updates: ids.map((id) => ({ createdAt, id, title: 'A record' })) };
}

function describedIds(): ReadonlyArray<string> {
  return personIdsIn({ part: 'card' }).filter(
    (id) =>
      controlLike({ data: { id }, part: 'card' }).getAttribute('aria-description') ===
      newcomerTexts.spoken,
  );
}

async function visit(store: MemoryStore, family = sceneFamily): Promise<void> {
  openWholePage({ family });
  await settledAnswers();
  clock.time += LATER_IN_MILLISECONDS;
  vi.setSystemTime(clock.time);
  serveWorker(RELATIVE_EMAIL, store);
  pageAction('toggleNotifications')();
  await settledAnswers();
}

test('marks nobody on the first visit, nor on the next one', async () => {
  const store = memoryStore();
  await visit(store);
  expect(controlsLike(badge)).toHaveLength(0);
  await visit(store);
  expect(controlsLike(badge)).toHaveLength(0);
});

test('marks who entered since the last visit until the sheet opens', async () => {
  const store = memoryStore();
  await visit(store, familyBefore());
  await visit(store);
  expect(describedIds()).toStrictEqual([NEWCOMER]);
  expect(controlsLike(badge).map(({ textContent }) => textContent)).toStrictEqual([
    newcomerTexts.badge,
  ]);
  pageAction('render')(false);
  expect(describedIds()).toStrictEqual([NEWCOMER]);
  pageAction('openPerson')(NEWCOMER);
  expect(controlsLike(badge)).toHaveLength(0);
  await settledAnswers();
  await visit(store);
  expect(describedIds()).toStrictEqual([]);
});

test('takes every badge away when all the news are marked as read', async () => {
  const store = memoryStore();
  await visit(store, familyBefore());
  await visit(store);
  readEverything();
  await settledAnswers();
  await visit(store);
  expect(controlsLike(badge)).toHaveLength(0);
});

test('keeps the badges of each person apart', async () => {
  const store = memoryStore();
  await visit(store, familyBefore());
  await visit(store);
  expect(describedIds()).toStrictEqual([NEWCOMER]);
  await visit(memoryStore());
  expect(controlsLike(badge)).toHaveLength(0);
});

test('puts a dot on the closed limb that holds a newcomer', async () => {
  const store = memoryStore();
  await visit(store, familyBefore('half'));
  await visit(store);
  expect(controlsLike(badge)).toHaveLength(0);
  const limb = { data: { bud: SIBLINGS_BUD } };
  expect(controlsLike({ part: 'newcomer-dot' })).toHaveLength(1);
  expect(controlsLike({ inside: limb, part: 'newcomer-dot' })).toHaveLength(1);
  toggleBud(SIBLINGS_BUD);
  expect(controlsLike({ part: 'newcomer-dot' })).toHaveLength(0);
  expect(describedIds()).toStrictEqual(['half']);
});

test('shows only the newcomers, and keeps the one whose sheet opens', async () => {
  const store = memoryStore();
  await visit(store, familyBefore());
  await visit(store);
  controlOf('filters-button').click();
  press({ inside: { data: { option: 'new' }, inside: 'news-trait-list' }, part: 'only' });
  const shown = personIdsIn({ inside: 'world', part: 'card' });
  expect(shown.toSorted()).toStrictEqual(['child', 'father', NEWCOMER]);
  pageAction('openPerson')(NEWCOMER);
  pageAction('render')(false);
  expect(personIdsIn({ inside: 'world', part: 'card' })).toStrictEqual(shown);
});

test('says that nobody is new', async () => {
  await visit(memoryStore());
  controlOf('filters-button').click();
  press({ inside: { data: { option: 'new' }, inside: 'news-trait-list' }, part: 'only' });
  expect(messageState.current().toast.text).toBe(newcomerTexts.nobody);
});

test('starts the bell at zero, and counts only what comes later', async () => {
  const store = memoryStore();
  await visit(store, familyWithNews('record', 'clue'));
  expect(bellStore.current().unreadCount).toBe(0);
  await visit(store, familyWithNews('record', 'clue', 'later'));
  expect(bellStore.current().unreadCount).toBe(1);
});

test('shows no number while the server has not told what was read', () => {
  openWholePage({ family: familyWithNews('unseen') });
  expect(bellStore.current().unreadCount).toBe(0);
});
