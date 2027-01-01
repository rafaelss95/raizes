import { expect, test } from 'vitest';
import {
  ancestorLines,
  ancestorNumber,
  FEWEST_MEETING_LINES,
  isProbableLine,
  meetingLineCount,
  sharedStepCount,
} from '#source/client/family/ancestor-numbers';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';
import { familyOfCousins } from '#tests/support/shared-ancestors';

const MOTHER_NUMBER = 3;
const idsInOrder = ['child', 'father', 'mother', 'grandfather', 'grandmother'];
const olderParents = new Map([['elder', { father: 'late-elder' }]]);

test('numbers the father with twice the child, and the mother with one more', () => {
  setFamily(familyWith({}));
  const numbers = idsInOrder.map((id) => ancestorNumber('child', id));
  expect(numbers).toStrictEqual(idsInOrder.map((_id, index) => index + 1));
  expect(ancestorNumber('child', 'half')).toBeNull();
});

test('starts again from another person', () => {
  setFamily(familyWith({}));
  expect(ancestorNumber('father', 'grandmother')).toBe(MOTHER_NUMBER);
  expect(ancestorNumber('father', 'child')).toBeNull();
});

test('numbers the mother of someone without a known father', () => {
  setFamily(familyWith({ child: { father: 'stranger' } }));
  expect(ancestorNumber('child', 'mother')).toBe(MOTHER_NUMBER);
});

test('gives one number for each line to the same ancestor', () => {
  setFamily(familyOfCousins());
  expect(ancestorLines('child', 'elder')).toStrictEqual([
    { ids: ['child', 'father', 'first-brother', 'elder'], number: 8 },
    { ids: ['child', 'mother', 'second-brother', 'elder'], number: 12 },
  ]);
  expect(meetingLineCount('child', 'elder')).toBe(FEWEST_MEETING_LINES);
  expect(meetingLineCount('child', 'father')).toBe(0);
});

test('marks only the ancestor where the lines meet', () => {
  const family = familyOfCousins();
  const people = family.people.map((person) => ({ ...person, ...olderParents.get(person.id) }));
  setFamily({ ...family, people });
  expect(ancestorLines('child', 'late-elder')).toHaveLength(FEWEST_MEETING_LINES);
  expect(meetingLineCount('child', 'late-elder')).toBe(0);
});

test('tells where the lines part', () => {
  setFamily(familyOfCousins());
  expect(sharedStepCount(ancestorLines('child', 'elder'))).toBe(1);
  expect(sharedStepCount(ancestorLines('child', 'father'))).toBe(0);
});

test('tells the line that passes a probable link', () => {
  setFamily(
    familyWith({ child: { proof: Proof.CERTIFICATE }, father: { parentageProof: Proof.PROBABLE } }),
  );
  const lines = ['father', 'grandfather'].flatMap((id) => ancestorLines('child', id));
  expect(lines.map((line) => isProbableLine(line))).toStrictEqual([false, true]);
});
