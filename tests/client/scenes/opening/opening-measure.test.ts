import { expect, test } from 'vitest';
import { SentenceLines } from '#source/client/design-system/film-ending';
import { setFamily } from '#source/client/family/family-store';
import {
  balancedSentence,
  firstSentenceFit,
  narrowerFit,
  sampleNarration,
  sentenceOnOneLine,
} from '#source/client/scenes/opening/opening-measure';
import { sceneFamily } from '#tests/support/scene-family';

test('keeps the size of a sentence that fits', () =>
  expect(narrowerFit({ fontSize: 23, room: 350, width: 350 })).toBeNull());

test('makes a wide sentence smaller, and never smaller than the eye can read', () => {
  const size = narrowerFit({ fontSize: 23, room: 350, width: 400 })?.size;
  expect(size).toBeCloseTo(19.8);
  expect(narrowerFit({ fontSize: 23, room: 350, width: 780 })).toStrictEqual({
    lines: SentenceLines.ONE,
    size: 17,
  });
});

test('keeps on one line only the sentence that counts people', () => {
  setFamily(sceneFamily);
  expect(firstSentenceFit('child')).toBe(sentenceOnOneLine);
  expect(firstSentenceFit('grandfather')).toBe(balancedSentence);
  expect(sampleNarration('child').ancestorCount).not.toBeNull();
  expect(sampleNarration('grandfather').ancestorCount).toBeNull();
});
