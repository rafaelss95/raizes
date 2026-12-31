import { expect, test } from 'vitest';
import { setFamily } from '#source/client/family/family-store';
import { LetterStyle, textWidth } from '#source/client/scenes/print-tree/letter-outlines';
import {
  posterDates,
  posterName,
  wrappedLines,
} from '#source/client/scenes/print-tree/print-names';
import { printTexts } from '#source/client/texts/print-texts';
import { familyWithPerson } from '#tests/support/scene-family';

const style = { size: 5, style: LetterStyle.REGULAR };

test('shows no date of the living', () => {
  setFamily(familyWithPerson('father', { isDeceased: false, shortBirth: '1970' }));
  expect(posterDates('father')).toBe('');
});

test('shows the years of who has died', () => {
  setFamily(
    familyWithPerson('father', { isDeceased: true, shortBirth: '1970', shortDeath: '2001' }),
  );
  expect(posterDates('father')).toContain('1970');
});

test('names a child whose name nobody knows', () => {
  setFamily(familyWithPerson('father', { isPlaceholder: true }));
  expect(posterName('father')).toBe(printTexts.unnamedChild);
});

test('keeps a short name in one line and never ends a line in a particle', () => {
  const limits = { lineCount: 3, width: 20 };
  expect(wrappedLines('Alma', style, limits).lines).toStrictEqual(['Alma']);
  const { lines, width } = wrappedLines('Alma Rocha da Duna Prado', style, limits);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.join(' ')).toBe('Alma Rocha da Duna Prado');
  expect(lines.some((line) => line.endsWith(' da'))).toBe(false);
  expect(width).toBe(Math.max(...lines.map((line) => textWidth(line, style))));
});
