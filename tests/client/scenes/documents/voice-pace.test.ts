import { expect, test } from 'vitest';
import { buildReadingScript, lineStep } from '#source/client/scenes/documents/reading-script';
import { rateToVoice, voiceSpan } from '#source/client/scenes/documents/voice-pace';
import { sampleDocument } from '#tests/support/scene-family';

const places = [{ firstLine: 0, lastLine: 1, passage: 0 }] as const;
const script = buildReadingScript(sampleDocument, { height: 600, width: 1000 });
const first = lineStep(script, { lineIndex: 0, passageIndex: 0 });
const second = lineStep(script, { lineIndex: 1, passageIndex: 0 });

test('gives the whole phrase to a voice that does not tell its words', () => {
  expect(voiceSpan(script, { places, spokenShare: null })).toStrictEqual({
    from: first?.startTime,
    to: second?.endTime,
  });
});

test('finds the line of the word that is spoken', () => {
  const span = voiceSpan(script, { places, spokenShare: 0.75 });
  expect(span?.from).toBeGreaterThan(Number(second?.startTime));
  expect(span?.from).toBeLessThan(Number(second?.endTime));
  expect(span?.to).toBe(span?.from);
});

test('has no place for a phrase outside the reading', () => {
  const unknown = [{ firstLine: 7, lastLine: 7, passage: 7 }];
  expect(voiceSpan(script, { places: unknown, spokenShare: null })).toBeNull();
});

test.each([
  { expected: 1, time: 5 },
  { expected: 0, time: 9 },
  { expected: 2, time: 3.5 },
  { expected: 4, time: 0 },
])('reads at $expected times the pace at second $time', ({ expected, time }) => {
  expect(rateToVoice(time, { from: 4, to: 6 })).toBe(expected);
});
