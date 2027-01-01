import { expect, test } from 'vitest';
import { SearchOutcome } from '#source/client/family/family-types';
import { INQUIRIES_FILE, SEARCHES_FILE } from '#source/infrastructure/access-rules';
import { RESEARCH_JOURNAL_PATH } from '#source/infrastructure/wire-format';
import { inquiryOf, searchOf } from '#tests/support/journal-entries';
import { memoryStore } from '#tests/support/memory-store';
import {
  ADMINISTRATOR_EMAIL,
  callWorker,
  listAt,
  RELATIVE_EMAIL,
} from '#tests/support/worker-calls';

const siteFiles = {
  [INQUIRIES_FILE]: JSON.stringify([
    inquiryOf([], { contacts: [{ email: 'desk@example.test', name: 'Ana' }] }),
  ]),
  [SEARCHES_FILE]: JSON.stringify([searchOf(), searchOf({ outcome: SearchOutcome.ASKED })]),
};

test('gives the contacts and what was asked only to the owner', async () => {
  const store = memoryStore();
  const owner = await callWorker(store, 'GET', RESEARCH_JOURNAL_PATH, {
    email: ADMINISTRATOR_EMAIL,
    siteFiles,
  });
  expect(owner.text).toContain('desk@example.test');
  expect(listAt(owner.body, 'searches')).not.toHaveLength(1);
  const relative = await callWorker(store, 'GET', RESEARCH_JOURNAL_PATH, {
    email: RELATIVE_EMAIL,
    siteFiles,
  });
  expect(relative.text).not.toMatch(/desk@example\.test|Ana/u);
  expect(listAt(relative.body, 'inquiries')).toHaveLength(1);
  expect(listAt(relative.body, 'searches')).toHaveLength(1);
});

test('answers with empty lists when the site has no diary', async () => {
  const { body } = await callWorker(memoryStore(), 'GET', RESEARCH_JOURNAL_PATH);
  expect(body).toMatchObject({ inquiries: [], searches: [] });
});

test('never serves the file itself', async () => {
  const { text } = await callWorker(memoryStore(), 'GET', `/${INQUIRIES_FILE}`, { siteFiles });
  expect(text).not.toContain('Harbour');
});
