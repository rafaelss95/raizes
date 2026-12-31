import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { expect, test } from 'vitest';
import type { Point } from '#source/client/motion/curves';
import {
  curvedTextPath,
  LetterStyle,
  TextAlign,
  textPath,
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

test('measures a text by its letters', () => {
  expect(textWidth('', style)).toBe(0);
  expect(textWidth('Alma Rocha', style)).toBeGreaterThan(textWidth('Alma', style));
  expect(textWidth('Alma', { ...style, size: 20 })).toBeCloseTo(textWidth('Alma', style) * 2);
  expect(textWidth('Alma', { ...style, spacing: 1 })).toBeGreaterThan(textWidth('Alma', style));
});

test('writes a letter it does not know without its accent, or leaves it out', () => {
  expect(textPath('\u1EBD', { ...style, x: 0, y: 0 })).toBe(
    textPath('e', { ...style, x: 0, y: 0 }),
  );
  expect(textPath('\u4E16', { ...style, x: 0, y: 0 })).toBe('');
});

test('starts a text at its place or centers it', () => {
  const place = { ...style, x: 100, y: 50 };
  const left = firstPlace(textPath('HH', { ...place, align: TextAlign.LEFT }));
  const middle = firstPlace(textPath('HH', { ...place, align: TextAlign.CENTER }));
  expect(left - middle).toBeCloseTo(textWidth('HH', style) / 2, 1);
});

test('turns an upright text and a curved one', () => {
  const place = { ...style, x: 0, y: 0 };
  expect(textPath('H', { ...place, isUpright: true })).not.toBe(textPath('H', place));
  const circle = { ...style, middle: -Math.PI / 2, pointAt, radius: 100 };
  const outside = curvedTextPath('H', { ...circle, isReadFromOutside: true });
  const inside = curvedTextPath('H', { ...circle, isReadFromOutside: false });
  expect(outside).not.toBe(inside);
  expect(outside).toMatch(/^M/u);
});
