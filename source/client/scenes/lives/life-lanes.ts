import type { LifeSpan } from '#source/client/scenes/lives/life-spans';

const SIDE_COUNT = 2;
const YEARS_BETWEEN_LIVES = 4;

export function laneLives(spans: ReadonlyArray<LifeSpan>): LivesInLanes {
  const lines = packedLanes(spans.filter(({ from, to }) => to > from));
  const marks = packedLanes(spans.filter(({ from, to }) => to === from));
  const count = lines.count + marks.count;
  const lives = [
    lines.lives,
    marks.lives.map(({ lane, span }) => ({ lane: lines.count + lane, span })),
  ].flat();
  return { count, lives: lives.map(({ lane, span }) => ({ lane: fromCenter(lane, count), span })) };
}

function fromCenter(order: number, count: number): number {
  const step = Math.ceil(order / SIDE_COUNT);
  const center = Math.floor((count - 1) / SIDE_COUNT);
  return order % SIDE_COUNT === 1 ? center + step : center - step;
}

function packedLanes(spans: ReadonlyArray<LifeSpan>): LivesInLanes {
  const lastYears: number[] = [];
  const lives = spans.map((span) => {
    const free = lastYears.findIndex((year) => year + YEARS_BETWEEN_LIVES < span.from);
    const lane = free === -1 ? lastYears.length : free;
    lastYears[lane] = span.to;
    return { lane, span };
  });
  return { count: lastYears.length, lives };
}

export type LaneLife = { lane: number; span: LifeSpan };

export type LivesInLanes = { count: number; lives: ReadonlyArray<LaneLife> };
