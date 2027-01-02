import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { FanSector, FanShape } from '#source/client/tree/fan/fan-geometry';
import { fanShape, rowSectors } from '#source/client/tree/fan/fan-geometry';
import { CurvedText, StraightText } from '#source/client/tree/fan/fan-text';

const flat = fanShape({ height: 700, isCovered: false, left: 0, top: 0, width: 1400 }, 6);
const upright = fanShape({ height: 1400, isCovered: false, left: 0, top: 0, width: 700 }, 6);
const words = { fill: 'black', name: 'Ana & Lia', years: '1900 a 1970' };

function firstSector(shape: FanShape, ring: number): FanSector {
  const [sector] = rowSectors(['one', 'two', 'three', 'four'], ring, ['child', 'other'], shape);
  if (sector == null) {
    throw new TypeError('The row has no sector.');
  }
  return sector;
}

function drawn(written: ReactElement): string {
  return render(<svg>{written}</svg>).container.innerHTML;
}

function sizesIn(html: string): ReadonlyArray<number> {
  return [...html.matchAll(/font-size="(?<size>[\d.]+)"/gu)].map((match) =>
    Number(match.groups?.size),
  );
}

test('writes the name and the years along the ring', () => {
  const html = drawn(
    <CurvedText look={{ ...words, arc: 300, layout: flat, sector: firstSector(flat, 2) }} />,
  );
  expect(html).toContain('href="#curve-name-2-0"');
  expect(html).toContain('href="#curve-years-2-0"');
  expect(html).toContain('Ana &amp; Lia');
  const [name = 0, years = 0] = sizesIn(html);
  expect(name).toBeGreaterThan(years);
});

test('turns the line over below the middle so nobody reads upside down', () => {
  const sector = firstSector(upright, 2);
  const look = { ...words, arc: 300, layout: upright };
  const turned = { ...sector, endAngle: 1.2, middleAngle: 0.8, startAngle: 0.4 };
  const above = drawn(<CurvedText look={{ ...look, sector }} />);
  const below = drawn(<CurvedText look={{ ...look, sector: turned }} />);
  expect(above).toMatch(/0 0 1 /u);
  expect(below).toMatch(/0 0 0 /u);
});

test('makes a long name smaller to fit the arc', () => {
  const look = { ...words, arc: 120, layout: flat, sector: firstSector(flat, 2) };
  const [short = 0] = sizesIn(drawn(<CurvedText look={look} />));
  const name = 'Ana Lia do Bosque Lago e Serra';
  const [long = 0] = sizesIn(drawn(<CurvedText look={{ ...look, name }} />));
  expect(long).toBeLessThan(short);
});

test.each([
  { arc: 60, lineCount: 2 },
  { arc: 30, lineCount: 2 },
  { arc: 15, lineCount: 1 },
])('writes $lineCount lines across an arc of $arc pixels', ({ arc, lineCount }) => {
  const html = drawn(
    <StraightText look={{ ...words, arc, layout: flat, sector: firstSector(flat, 4) }} />,
  );
  expect(sizesIn(html)).toHaveLength(lineCount);
});

test.each([
  { middleAngle: -Math.PI * 0.75, turn: '45.0' },
  { middleAngle: -Math.PI / 4, turn: '-45.0' },
])('turns the text $turn degrees to be read from left to right', ({ middleAngle, turn }) => {
  const sector = { ...firstSector(flat, 4), middleAngle };
  expect(drawn(<StraightText look={{ ...words, arc: 60, layout: flat, sector }} />)).toContain(
    `rotate(${turn})`,
  );
});

test('writes smaller on a fan that stands upright', () => {
  const [onFlat = 0] = sizesIn(
    drawn(
      <StraightText look={{ ...words, arc: 60, layout: flat, sector: firstSector(flat, 4) }} />,
    ),
  );
  const [onUpright = 0] = sizesIn(
    drawn(
      <StraightText
        look={{ ...words, arc: 60, layout: upright, sector: firstSector(upright, 4) }}
      />,
    ),
  );
  expect(onUpright).toBeLessThan(onFlat);
});
