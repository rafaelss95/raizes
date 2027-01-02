import { expect, test } from 'vitest';
import {
  gatheredMoves,
  grownMoves,
  settledMoves,
} from '#source/client/scenes/book-preview/page-moves';
import { SampleName, samples } from '#source/client/scenes/book-preview/samples';
import { bookOrder, BookPart } from '#source/client/scenes/book/book-types';

const desk = { height: 200, width: 358, x: 0, y: 0 };
const slot = { height: 36, width: 52, x: 300, y: 400 };
const areas = { desk, slots: new Map(bookOrder.map((part) => [part, slot] as const)) };
const film = { height: 300, width: 358, x: 0, y: 0 };
const everything = new Set(bookOrder);
const withoutPeople = new Set(bookOrder.filter((part) => part !== BookPart.PEOPLE));
const people = [SampleName.PERSON, SampleName.PARENT];

function isResting(): boolean {
  return false;
}

test('puts the pages in place at once when nothing changed', () => {
  const settling = { areas, chosen: everything, isMoving: isResting };
  for (const before of [null, everything]) {
    const { labels, pages } = settledMoves({ ...settling, before });
    expect([...labels.keys()]).toStrictEqual([...bookOrder]);
    expect([...pages.keys()]).toStrictEqual(samples.map(({ name }) => name));
    expect(new Set([...pages.values()].map(({ duration }) => duration))).toStrictEqual(
      new Set([0]),
    );
  }
});

test('lifts only the pages of the part that leaves, over the others', () => {
  const moved = settledMoves({
    areas,
    before: everything,
    chosen: withoutPeople,
    isMoving: isResting,
  });
  const lifted = [...moved.pages].filter(([, { isLifted }]) => isLifted);
  expect(lifted.map(([name]) => name)).toStrictEqual(people);
  expect(moved.labels.has(BookPart.PEOPLE)).toBe(false);
  for (const [, { layer, place }] of lifted) {
    expect(layer).toBeGreaterThan(samples.length);
    expect(place.y).toBeGreaterThan(desk.height);
  }
});

test('keeps the layer of a page that is still on its way', () => {
  const { pages } = settledMoves({
    areas,
    before: withoutPeople,
    chosen: withoutPeople,
    isMoving: (name) => name === SampleName.PERSON,
  });
  expect(pages.get(SampleName.PERSON)?.layer).toBeNull();
  expect(pages.get(SampleName.PARENT)?.layer).not.toBeNull();
  expect(pages.get(SampleName.PERSON)?.duration).toBeGreaterThan(0);
});

test('gathers only the chosen pages and then grows them, tilted', () => {
  const gathered = gatheredMoves(withoutPeople, film).pages;
  const grown = grownMoves(withoutPeople, film).pages;
  expect(gathered.has(SampleName.PERSON)).toBe(false);
  expect([...grown.keys()]).toStrictEqual([...gathered.keys()]);
  const [small, large] = [gathered, grown].map((pages) => pages.get(SampleName.COVER)?.place);
  expect.assert(small != null);
  expect.assert(large != null);
  expect(large.scale).toBeGreaterThan(small.scale);
  expect(small.turn).toBeCloseTo(0);
  expect(large.turn).toBeLessThan(0);
});
