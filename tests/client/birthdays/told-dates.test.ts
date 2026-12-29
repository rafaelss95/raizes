import { expect, test } from 'vitest';
import { toldDatesFrom } from '#source/client/birthdays/told-dates';

test('reads the stored dates and leaves the broken ones out', () => {
  const dates = toldDatesFrom(
    '{"complete":{"day":3,"month":4,"year":1960},"now":{"day":5,"month":6},"wrong":{"day":"x"}}',
  );
  expect(JSON.stringify([...dates])).toBe(
    '[["complete",{"day":3,"month":4,"year":1960}],["now",{"day":5,"month":6,"year":null}]]',
  );
});

test.each([null, 'broken', '7', 'null'])('has no date in %s', (text) => {
  expect(toldDatesFrom(text).size).toBe(0);
});
