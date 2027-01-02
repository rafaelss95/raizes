import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { expect, test } from 'vitest';
import type { DotGroup } from '#source/client/scenes/family-dots/dot-chapters';
import { dotLayout } from '#source/client/scenes/family-dots/dot-layout';

const HALF_LABEL_IN_PIXELS = 48;
const UNKNOWN_COUNT = 900;
const written = ['1343', '1299 32 12', '5 1284 54', '5 2 77 675 193 84 55 7', '188 93 18 8 3 2'];
const sizes = [
  { height: 300, width: 393 },
  { height: 500, width: 320 },
  { height: 560, width: 1280 },
];

function groupOf(count: number, order: number, isUnknown = false): DotGroup {
  const ids = Array.from({ length: count }, (_id, index) => `${String(order)}-${String(index)}`);
  return { ids, isUnknown, key: String(order), name: 'Group' };
}

test.each(written.flatMap((counts) => sizes.map((size) => ({ counts, size }))))(
  'keeps the dots and the names of $counts inside $size.width by $size.height',
  ({ counts, size }) => {
    const shown = counts.split(' ').map((count) => numberFrom(count));
    const groups = [
      ...shown.map((count, order) => groupOf(count, order)),
      groupOf(UNKNOWN_COUNT, shown.length, true),
    ];
    for (const { dots, label } of dotLayout({ groups, note: '', title: '' }, size)) {
      expect(label.x).toBeGreaterThanOrEqual(HALF_LABEL_IN_PIXELS);
      expect(label.x).toBeLessThanOrEqual(size.width - HALF_LABEL_IN_PIXELS);
      expect(label.y).toBeLessThan(size.height);
      for (const { x, y } of dots) {
        expect(Math.min(x, y, size.width - x, size.height - y)).toBeGreaterThan(0);
      }
    }
  },
);
