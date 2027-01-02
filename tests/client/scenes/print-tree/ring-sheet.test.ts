import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { setFamily } from '#source/client/family/family-store';
import { ringSheet } from '#source/client/scenes/print-tree/ring-sheet';
import { textsOutside } from '#tests/client/scenes/fakes/drawn-texts';
import { FakePage } from '#tests/client/scenes/fakes/fake-brand-page';
import { crowdedFamily } from '#tests/support/crowded-family';
import { sceneFamily } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const HEART_INK = '#d99e48';
const HEART_NAME_INK = '#2a1a0c';
const plateInks = new Set([HEART_INK, '#1c3d2d', '#2c6a48', '#4c3218', '#9a5a22']);
const textInks = new Set([HEART_NAME_INK, '#c5e4cb', '#f9dba4', '#fdf6e4']);
const longNames = [
  'Maria Gertrudes da Conceição Albuquerque de Vasconcellos',
  'Ângela',
  'Ó de Ágata',
];
const families = [
  { family: sceneFamily, name: 'a small family' },
  { family: wideFamily, name: 'seven full rings' },
  { family: crowdedFamily(12), name: 'twelve generations' },
  { family: crowdedFamily(20), name: 'twenty generations' },
];

function withLongTexts(family: Family): Family {
  const people = family.people.map((person, index) => ({
    ...person,
    isDeceased: true,
    name: longNames[index % longNames.length] ?? person.name,
    shortBirth: '~1805',
    shortDeath: 'até 1900',
  }));
  return { ...family, people };
}

function textsOutOfPlace(family: Family): number {
  setFamily(family);
  const { shapes }: PrintSheet = ringSheet(family.startPersonId);
  const texts = shapes.filter(
    ({ fill = '', letters = [] }) => letters.length > 0 && textInks.has(fill),
  );
  const plates = shapes.filter(({ fill = '', path }) => path != null && plateInks.has(fill));
  expect(texts.length).toBeGreaterThan(0);
  return textsOutside(texts, plates).length;
}

beforeEach(() => {
  vi.stubGlobal('document', new FakePage());
});

test.each(families)('keeps every name and date of $name inside its plate', ({ family }) =>
  expect(textsOutOfPlace(family)).toBe(0),
);

test.each(families)('keeps the longest names and dates of $name inside', ({ family }) =>
  expect(textsOutOfPlace(withLongTexts(family))).toBe(0),
);
