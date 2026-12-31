import { beforeEach, expect, test } from 'vitest';
import type { Memory } from '#source/client/family-dates/family-dates';
import { setViewer } from '#source/client/app/viewer';
import { memorySentence } from '#source/client/family-dates/date-sentences';
import { DateTrust } from '#source/client/family-dates/family-dates';
import { setFamily } from '#source/client/family/family-store';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { coupleKinText } from '#source/client/texts/date-sentences-texts';
import { ancestorWords, auntWords } from '#source/client/texts/generation-words';
import { sampleFamily } from '#tests/support/sample-family';

const wedding: Memory = {
  date: new Date('2030-01-01T00:00'),
  day: 1,
  kind: FactKind.MARRIAGE,
  month: 1,
  people: ['grandfather', 'grandmother'],
  place: '',
  remainingDayCount: 0,
  trust: DateTrust.PROVEN,
  year: 1931,
};

function sentenceOf(people: ReadonlyArray<string>, year = wedding.year): string {
  return memorySentence({ ...wedding, people, year });
}

beforeEach(() => {
  setViewer('child');
  setFamily(sampleFamily);
});

test('tells a marriage by the kinship of both to the reader', () => {
  expect(sentenceOf(['grandfather', 'grandmother'])).toBe(
    'Seus avós se casaram neste dia, há 99 anos',
  );
  expect(sentenceOf(['father', 'mother'])).toContain('Seus pais se casaram');
  expect(sentenceOf(['grandfather', 'aunt'])).toContain('Seu avô e sua tia se casaram');
});

test('puts the reader first, and says today for what happened today', () => {
  setViewer('mother');
  expect(sentenceOf(['father', 'mother'], wedding.date.getFullYear())).toMatch(
    /^Você e seu .+ se casaram hoje$/u,
  );
});

test('uses the names when the reader is unknown', () => {
  setViewer(null);
  expect(sentenceOf(['father', 'mother'])).not.toContain('Seu');
});

test('joins the couples of every distance', () => {
  const levels = { far: 12, greatAunt: 2, greatGreat: 4 };
  const farGrandparents = ancestorWords(levels.far);
  const greatAunts = auntWords(levels.greatAunt);
  const greatGrandparents = ancestorWords(levels.greatGreat);
  expect(coupleKinText(greatGrandparents.masculine, greatGrandparents.feminine)).toBe(
    'seus trisavós',
  );
  expect(coupleKinText(farGrandparents.masculine, farGrandparents.feminine)).toBe(
    'seus undecavós (11ºs)',
  );
  expect(coupleKinText(greatAunts.masculine, greatAunts.feminine)).toBe('seus tios-avós');
  expect(coupleKinText(greatAunts.feminine, greatAunts.feminine)).toBeNull();
  expect(coupleKinText(greatAunts.feminine, null)).toBeNull();
});
