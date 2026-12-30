import { expect, test } from 'vitest';
import { fullMomentText, shortMomentText } from '#source/client/texts/moment-texts';

const NOW = new Date('2026-03-04T12:00:00Z');

test.each([
  { expected: 'agora', moment: '2026-03-04T11:59:30Z' },
  { expected: 'agora', moment: '2026-03-04T12:05:00Z' },
  { expected: 'há 5 min.', moment: '2026-03-04T11:55:00Z' },
  { expected: 'há 3 h', moment: '2026-03-04T09:00:00Z' },
  { expected: 'ontem', moment: '2026-03-03T09:00:00Z' },
  { expected: 'há 7 dias', moment: '2026-02-25T12:00:00Z' },
  { expected: '10/02/2026', moment: '2026-02-10T12:00:00Z' },
])('writes $moment as $expected', ({ expected, moment }) => {
  expect(shortMomentText(moment, NOW)).toBe(expected);
});

test('writes the day and the time in full', () => {
  expect(fullMomentText('2026-03-04T12:00:00Z')).toMatch(/^04\/03\/2026, \d\d:00$/u);
});

test('writes nothing for a text that is not a moment', () => {
  expect(fullMomentText('soon')).toBeNull();
  expect(shortMomentText('soon', NOW)).toBeNull();
});
