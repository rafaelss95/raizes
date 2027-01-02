import { afterEach, expect, test, vi } from 'vitest';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { setFamily } from '#source/client/family/family-store';
import { familyWithPerson } from '#tests/support/scene-family';

afterEach(() => {
  vi.useRealTimers();
});

test.each([
  ['2027-02-28T12:00', true],
  ['2027-03-01T12:00', false],
  ['2028-02-28T12:00', false],
  ['2028-02-29T12:00', true],
])('greets a leap day birthday on %s: %s', (now, expected) => {
  vi.useFakeTimers({ now: new Date(now) });
  setFamily(familyWithPerson('aunt', { shortBirth: 'n. 29/02/2000' }));
  expect(isBirthdayToday('aunt')).toBe(expected);
});
