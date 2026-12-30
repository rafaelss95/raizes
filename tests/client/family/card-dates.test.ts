import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { personOf, setFamily } from '#source/client/family/family-store';
import { cardCopy } from '#source/client/texts/card-texts';
import { sampleFamily } from '#tests/support/sample-family';

const { full, short } = cardCopy;
const deceased = { isDeceased: true };

function show(changes: Partial<Person>): ReadonlyArray<string> {
  setFamily(sampleFamily);
  const person = { ...personOf('aunt'), ...changes };
  return [cardYears(person), shortCardYears(person)];
}

test.each([
  [{ shortBirth: 'n. 02/03/2001' }, 'n. 2001', 'n. 2001'],
  [{ shortBirth: 'n. ~1952' }, 'n. ~1952', 'n. ~1952'],
  [{ shortBirth: 'n. 02/03' }, 'n. 02/03', 'n. 02/03'],
  [{}, full.withoutDate, short.withoutDate],
])('writes a living person with %o as "%s"', (changes, longText, shortText) => {
  expect(show(changes)).toStrictEqual([longText, shortText]);
});

test.each([
  [{ shortBirth: 'n. 01/02/1930', shortDeath: '03/04/1999' }, '1930 – † 1999', '1930–†1999'],
  [{ shortBirth: 'n. ~1805' }, '~1805 – † ?', '~1805–†?'],
  [{ shortDeath: '03/04/1999' }, '? – † 1999', '?–†1999'],
  [{}, full.deceasedWithoutDate, short.deceasedWithoutDate],
])('writes who has died with %o as "%s"', (changes, longText, shortText) => {
  expect(show({ ...deceased, ...changes })).toStrictEqual([longText, shortText]);
});
