import { expect, test } from 'vitest';
import type { FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import { fanShape, rowSectors } from '#source/client/tree/fan/fan-geometry';
import { curvedTextHtml, straightTextHtml } from '#source/client/tree/fan/fan-text';

const flat = fanShape({ height: 700, isCovered: false, left: 0, top: 0, width: 1400 }, 6);
const upright = fanShape({ height: 1400, isCovered: false, left: 0, top: 0, width: 700 }, 6);
const text = { fill: 'black', name: 'Ana & Lia', years: '1900 a 1970' };

function firstSector(shape: FanShape, ring: number): FanSector {
  const [sector] = rowSectors(['one', 'two', 'three', 'four'], ring, ['child', 'other'], shape);
  if (sector == null) {
    throw new TypeError('The row has no sector.');
  }
  return sector;
}

function sizesIn(html: string): ReadonlyArray<number> {
  return [...html.matchAll(/font-size="(?<size>[\d.]+)"/gu)].map((match) =>
    Number(match.groups?.size),
  );
}

test('writes the name and the years along the ring', () => {
  const html = curvedTextHtml({ ...text, arc: 300, layout: flat, sector: firstSector(flat, 2) });
  expect(html).toContain('href="#curve-name-2-0"');
  expect(html).toContain('href="#curve-years-2-0"');
  expect(html).toContain('Ana &amp; Lia');
  const [name = 0, years = 0] = sizesIn(html);
  expect(name).toBeGreaterThan(years);
});

test('turns the line over below the middle so nobody reads upside down', () => {
  const sector = firstSector(upright, 2);
  const above = curvedTextHtml({ ...text, arc: 300, layout: upright, sector });
  const below = curvedTextHtml({
    ...text,
    arc: 300,
    layout: upright,
    sector: { ...sector, endAngle: 1.2, middleAngle: 0.8, startAngle: 0.4 },
  });
  expect(above).toMatch(/0 0 1 /u);
  expect(below).toMatch(/0 0 0 /u);
});

test('makes a long name smaller to fit the arc', () => {
  const place = { arc: 120, layout: flat, sector: firstSector(flat, 2) };
  const [short = 0] = sizesIn(curvedTextHtml({ ...text, ...place }));
  const name = 'Ana Lia do Bosque Lago e Serra';
  const [long = 0] = sizesIn(curvedTextHtml({ ...text, ...place, name }));
  expect(long).toBeLessThan(short);
});

test.each([
  { arc: 60, lineCount: 2 },
  { arc: 30, lineCount: 2 },
  { arc: 15, lineCount: 1 },
])('writes $lineCount lines across an arc of $arc pixels', ({ arc, lineCount }) => {
  const html = straightTextHtml({ ...text, arc, layout: flat, sector: firstSector(flat, 4) });
  expect(sizesIn(html)).toHaveLength(lineCount);
});

test.each([
  { middleAngle: -Math.PI * 0.75, turn: '45.0' },
  { middleAngle: -Math.PI / 4, turn: '-45.0' },
])('turns the text $turn degrees to be read from left to right', ({ middleAngle, turn }) => {
  const sector = { ...firstSector(flat, 4), middleAngle };
  expect(straightTextHtml({ ...text, arc: 60, layout: flat, sector })).toContain(`rotate(${turn})`);
});

test('writes smaller on a fan that stands upright', () => {
  const [onFlat = 0] = sizesIn(
    straightTextHtml({ ...text, arc: 60, layout: flat, sector: firstSector(flat, 4) }),
  );
  const [onUpright = 0] = sizesIn(
    straightTextHtml({ ...text, arc: 60, layout: upright, sector: firstSector(upright, 4) }),
  );
  expect(onUpright).toBeLessThan(onFlat);
});
