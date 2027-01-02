import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import type { LaneLife } from '#source/client/scenes/lives/life-lanes';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { laneLives } from '#source/client/scenes/lives/life-lanes';
import { aliveIn, currentYear, lifeSpans } from '#source/client/scenes/lives/life-spans';
import { changedPerson, writtenFamily } from '#tests/support/written-family';

const LAST_YEAR = 1760;

function idsIn(year: number): ReadonlyArray<string> {
  return aliveIn(lifeSpans('child'), year).map(({ id }) => id);
}

function idsInLane(
  lives: ReadonlyArray<LaneLife>,
  lane: number,
  year: number,
): ReadonlyArray<string> {
  const livingIds = new Set(idsIn(year));
  return lives.flatMap((life) =>
    life.lane === lane && livingIds.has(life.span.id) ? [life.span.id] : [],
  );
}

function spanOf(id: string, changes: Partial<Person>): LifeYears | null {
  const cleared = {
    baptism: '',
    birth: '',
    death: '',
    marriage: '',
    shortBirth: '',
    shortDeath: '',
  };
  setFamily(changedPerson(writtenFamily(), id, { ...cleared, ...changes }));
  const span = lifeSpans('child').find((each) => each.id === id);
  return span == null ? null : { from: span.from, to: span.to };
}

beforeEach(() => {
  setFamily(writtenFamily());
  setViewer('child');
});

test('goes from the birth to the death', () =>
  expect(spanOf('father', { birth: '10/02/1700', death: '03/04/1760' })).toStrictEqual({
    from: 1700,
    to: 1760,
  }));

test('does not count as alive until a year that only limits the death', () =>
  expect(spanOf('father', { birth: '1700', death: 'até 1760', marriage: '1725' })).toStrictEqual({
    from: 1700,
    to: 1725,
  }));

test('reaches today only for who is alive', () =>
  expect(spanOf('child', { birth: '1990', isDeceased: false })).toStrictEqual({
    from: 1990,
    to: currentYear(),
  }));

test('finds who lived in a year, with both ends', () => {
  spanOf('father', { birth: '1700', death: '1760' });
  expect(idsIn(LAST_YEAR)).toContain('father');
  expect(idsIn(LAST_YEAR + 1)).not.toContain('father');
});

test('never puts two lives of the same time in one lane', () => {
  const { count, lives } = laneLives(lifeSpans('child'));
  for (const { lane, span } of lives) {
    expect(idsInLane(lives, lane, span.from)).toStrictEqual([span.id]);
    expect(lane).toBeGreaterThanOrEqual(0);
    expect(lane).toBeLessThan(count);
  }
});

type LifeYears = { from: number; to: number };
