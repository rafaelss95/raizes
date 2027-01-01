import { expect, test } from 'vitest';
import { tabCountHtml } from '#source/client/windows/tab-count';

const MANY_ITEMS = 1249;

test('writes how many items a tab has and nothing when it has none', () => {
  expect(tabCountHtml(0)).toBe('');
  expect(tabCountHtml(MANY_ITEMS)).toContain('>1.249<');
});
