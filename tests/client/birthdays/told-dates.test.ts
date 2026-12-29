import { expect, test } from 'vitest';
import { toldDatesFrom } from '#source/client/birthdays/told-dates';

test('reads the dates in the current and in the earlier format', () => {
  const dates = toldDatesFrom(
    '{"earlier":{"dia":3,"mes":4,"ano":1960},"now":{"day":5,"month":6},"wrong":{"day":"x"}}',
  );
  expect(JSON.stringify([...dates])).toBe(
    '[["earlier",{"day":3,"month":4,"year":1960}],["now",{"day":5,"month":6,"year":null}]]',
  );
});

test.each([null, 'broken', '7', 'null'])('has no date in %s', (text) => {
  expect(toldDatesFrom(text).size).toBe(0);
});
