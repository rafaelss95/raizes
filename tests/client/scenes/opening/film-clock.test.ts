import { expect, test } from 'vitest';
import { FilmClock, MarkMoment } from '#source/client/scenes/opening/film-clock';

test('draws the mark, holds it, and lets it go', () => {
  const clock = new FilmClock();
  expect(clock.markMoment(1000, MarkMoment.DRAWING)).toBe(MarkMoment.DRAWING);
  expect(clock.markMoment(4200, MarkMoment.DRAWING)).toBe(MarkMoment.DRAWING);
  expect(clock.markMoment(4400, MarkMoment.DRAWING)).toBe(MarkMoment.DRAWN);
  expect(clock.markMoment(4600, MarkMoment.DRAWN)).toBe(MarkMoment.GONE);
});

test('holds the mark for one frame after a long pause, so the film is measured', () => {
  const clock = new FilmClock();
  clock.markMoment(0, MarkMoment.DRAWING);
  expect(clock.markMoment(9000, MarkMoment.DRAWING)).toBe(MarkMoment.DRAWN);
  expect(clock.markMoment(9016, MarkMoment.DRAWN)).toBe(MarkMoment.GONE);
});
