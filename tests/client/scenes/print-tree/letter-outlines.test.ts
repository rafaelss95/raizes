import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { expect, test } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import {
  curvedText,
  lettersPath,
  LetterStyle,
  straightText,
  TextAlign,
  textWidth,
} from '#source/client/scenes/print-tree/letter-outlines';

const style = { size: 10, style: LetterStyle.REGULAR };

function firstPlace(path: string): number {
  const [text = ''] = /-?\d+(?:\.\d+)?/u.exec(path) ?? [];
  return numberFrom(text);
}

function pointAt(radius: number, angle: number): Point {
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

function straightPath(text: string, place: Parameters<typeof straightText>[1]): string {
  return lettersPath(straightText(text, place));
}

test('measures a text by its letters', () => {
  expect(textWidth('', style)).toBe(0);
  expect(textWidth('Alma Rocha', style)).toBeGreaterThan(textWidth('Alma', style));
  expect(textWidth('Alma', { ...style, size: 20 })).toBeCloseTo(textWidth('Alma', style) * 2);
  expect(textWidth('Alma', { ...style, spacing: 1 })).toBeGreaterThan(textWidth('Alma', style));
});

test('writes a letter it does not know without its accent, or leaves it out', () => {
  expect(straightPath('\u1EBD', { ...style, x: 0, y: 0 })).toBe(
    straightPath('e', { ...style, x: 0, y: 0 }),
  );
  expect(straightPath('\u4E16', { ...style, x: 0, y: 0 })).toBe('');
});

test('starts a text at its place or centers it', () => {
  const place = { ...style, x: 100, y: 50 };
  const left = firstPlace(straightPath('HH', { ...place, align: TextAlign.LEFT }));
  const middle = firstPlace(straightPath('HH', { ...place, align: TextAlign.CENTER }));
  expect(left - middle).toBeCloseTo(textWidth('HH', style) / 2, 1);
});

test('turns an upright text and a curved one', () => {
  const place = { ...style, x: 0, y: 0 };
  expect(straightPath('H', { ...place, isUpright: true })).not.toBe(straightPath('H', place));
  const circle = { ...style, middle: -Math.PI / 2, pointAt, radius: 100 };
  const outside = lettersPath(curvedText('H', { ...circle, isReadFromOutside: true }));
  const inside = lettersPath(curvedText('H', { ...circle, isReadFromOutside: false }));
  expect(outside).not.toBe(inside);
  expect(outside).toMatch(/^M/u);
});
