import { beforeEach, expect, test } from 'vitest';
import type { AccessEmail } from '#source/client/access/access-client';
import {
  branchesAfterSwitch,
  branchNamesText,
  branchSwitchesHtml,
} from '#source/client/access/branch-switches';
import { setFamily } from '#source/client/family/family-store';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { sampleFamily } from '#tests/support/sample-family';

const administrator: AccessEmail = {
  addedAt: null,
  addedBy: null,
  branches: [],
  email: 'cousin@example.test',
  expiresAt: null,
  hasCalendarLink: false,
  id: '0c0c0c0c0c0c',
  isOnline: false,
  lastSeenAt: null,
  personId: 'father',
  profile: AccessProfile.ADMINISTRATOR,
  sessionEndsAt: null,
};

beforeEach(() => {
  setFamily(sampleFamily);
});

test('starts with the branches of the person turned on', () => {
  const html = branchSwitchesHtml(administrator);
  expect(html.match(/ checked/gv)).toHaveLength(1);
  expect(html).toMatch(/data-branch="lago"[^>]* checked/v);
});

test('keeps a choice only while it differs from the branches of the person', () => {
  const both = branchesAfterSwitch(administrator, 'bosque', true);
  expect(both).toStrictEqual(['lago', 'bosque']);
  const chosen = { ...administrator, branches: both };
  expect(branchesAfterSwitch(chosen, 'lago', false)).toStrictEqual(['bosque']);
  expect(branchesAfterSwitch(chosen, 'bosque', false)).toStrictEqual([]);
  expect(branchesAfterSwitch(administrator, 'lago', false)).toStrictEqual([]);
});

test('names the branches that are in the tree', () => {
  expect(branchNamesText(['lago', 'bosque'])).toBe('Lago e Bosque');
  expect(branchNamesText([''])).toBeNull();
});
