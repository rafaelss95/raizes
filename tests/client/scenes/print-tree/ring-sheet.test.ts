import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import type { PaperSheets, PrintSheet } from '#source/client/scenes/print-tree/print-types';
import type { RingPlates } from '#source/client/scenes/print-tree/ring-plates';
import { setFamily } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { ancestorDepths } from '#source/client/family/relatives';
import { hasRoomInLargerPaper, isLegible } from '#source/client/scenes/print-tree/print-paper';
import { PaperSize } from '#source/client/scenes/print-tree/print-types';
import { ringSheets } from '#source/client/scenes/print-tree/ring-papers';
import { ringPlates } from '#source/client/scenes/print-tree/ring-plates';
import { textsOutside } from '#tests/client/scenes/fakes/drawn-texts';
import { FakePage } from '#tests/client/scenes/fakes/fake-brand-page';
import { crowdedFamily } from '#tests/support/crowded-family';
import { sceneFamily } from '#tests/support/scene-family';
import { wideFamily } from '#tests/support/wide-family';

const HEART_INK = '#d99e48';
const HEART_NAME_INK = '#2a1a0c';
const ROUNDING = 1e-6;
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

function countWithin(depths: ReadonlyArray<number>, last: number): number {
  return depths.filter((depth) => depth <= last).length;
}

function lastDepth(sheet: PrintSheet | undefined, known: number): number {
  return sheet?.limit?.shown ?? known;
}

function overlapCount({ plates }: RingPlates): number {
  const rings = groupedBy(plates, ({ ring }) => ring);
  return [...rings.values()].flatMap((neighbors) => {
    const ordered = neighbors.toSorted((one, other) => one.start - other.start);
    const [first] = ordered;
    return ordered.filter(({ end }, index) => {
      const next = ordered[index + 1]?.start ?? (first?.start ?? 0) + Math.PI * 2;
      return end > next + ROUNDING;
    });
  }).length;
}

function sheetsOf(family: Family): PaperSheets {
  setFamily(family);
  return ringSheets(family.startPersonId);
}

function textsOutOfPlace(family: Family): number {
  return Math.max(...[...new Set(sheetsOf(family).values())].map((sheet) => textsOff(sheet)));
}

function textsOff({ shapes }: PrintSheet): number {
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

test.each(families)('keeps the names of $name legible in every paper', ({ family }) => {
  const longNamed = withLongTexts(family);
  for (const sheets of [sheetsOf(family), sheetsOf(longNamed)]) {
    for (const [paper, sheet] of sheets) {
      expect(isLegible(sheet, paper)).toBe(true);
    }
  }
});

test.each(families)('puts no plate of $name over another', ({ family }) => {
  for (const shown of [family, withLongTexts(family)]) {
    setFamily(shown);
    const known = Math.max(...ancestorDepths(shown.startPersonId).values());
    for (let generationCount = known; generationCount > 1; generationCount -= 1) {
      expect(overlapCount(ringPlates(shown.startPersonId, generationCount))).toBe(0);
    }
  }
});

test('leaves out only the oldest generations, and more in a smaller paper', () => {
  const family = crowdedFamily(20);
  const sheets = sheetsOf(family);
  const depths = [...ancestorDepths(family.startPersonId).values()];
  const known = Math.max(...depths);
  const shown = [PaperSize.A1, PaperSize.A2, PaperSize.A3].map((paper) => {
    const sheet = sheets.get(paper);
    const last = lastDepth(sheet, known);
    expect(sheet?.personCount).toBe(countWithin(depths, last));
    return last;
  });
  expect(shown).toStrictEqual(shown.toSorted((one, other) => other - one));
  expect(shown.at(-1)).toBeLessThan(known);
});

test('tells where a larger paper holds more generations', () => {
  const sheets = sheetsOf(crowdedFamily(20));
  const answers = new Map(
    [...sheets].map(([paper, sheet]) => [paper, hasRoomInLargerPaper(sheets, sheet)]),
  );
  expect(answers.get(PaperSize.A3)).toBe(true);
  expect(answers.get(PaperSize.A1)).toBe(false);
});

test('draws every generation where they all fit', () => {
  const limits = [...sheetsOf(sceneFamily).values()].map(({ limit }) => limit);
  expect(limits).toStrictEqual([null, null, null]);
});
