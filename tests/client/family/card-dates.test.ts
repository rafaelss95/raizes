import { expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { personOf, setFamily } from '#source/client/family/family-store';
import { cardCopy } from '#source/client/texts/card-texts';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithPerson } from '#tests/support/scene-family';

const { full, short } = cardCopy;
const deceased = { isDeceased: true };

function show(changes: Partial<Person>): ReadonlyArray<string> {
  setFamily(sampleFamily);
  const person = { ...personOf('aunt'), ...changes };
  return [cardYears(person), shortCardYears(person)];
}

test.each([
  [{ shortBirth: 'n. 02/03/2001' }, '2001 –', '2001–'],
  [{ shortBirth: 'n. ~1952' }, '~1952 –', '~1952–'],
  [{ shortBirth: 'n. 02/03' }, '02/03 –', '02/03–'],
  [{}, full.withoutDate, short.withoutDate],
])('writes a living person with %o as "%s"', (changes, longText, shortText) =>
  expect(show(changes)).toStrictEqual([longText, shortText]),
);

test.each([
  [{ shortBirth: 'n. 01/02/1930', shortDeath: '03/04/1999' }, '1930 – † 1999', '1930–†1999'],
  [{ shortBirth: 'n. ~1805' }, '~1805 – †', '~1805–†'],
  [{ shortDeath: '03/04/1999' }, '† 1999', '† 1999'],
  [{}, full.deceasedWithoutDate, short.deceasedWithoutDate],
])('writes who has died with %o as "%s"', (changes, longText, shortText) =>
  expect(show({ ...deceased, ...changes })).toStrictEqual([longText, shortText]),
);

test.each([
  ['Antes de 1919', '1863 – † até 1919', '1863–†'],
  ['Entre 1901 e 1903', '1863 – † 1901 a 1903', '1863–†'],
  ['Por volta de 1919', '1863 – † ~1919', '1863–†~1919'],
])('keeps the limits of the death "%s" out of the short form', (death, longText, shortText) => {
  const dates = { death, shortBirth: 'n. 1863', shortDeath: '' };
  expect(show({ ...deceased, ...dates })).toStrictEqual([longText, shortText]);
});

test.each([
  { death: 'Antes de 18/01/1962', longText: '† Citada em 1863' },
  { death: 'Antes de 26/10/1863', longText: '† até 1863' },
  { death: '04/05/1900', longText: '† 1900' },
])(
  'prefers the year of a mention to a later limit of the death "$death"',
  ({ death, longText }) => {
    const mentions = [{ title: 'Livro', year: '1863' }];
    setFamily(familyWithPerson('aunt', { mentions }));
    expect(cardYears({ ...personOf('aunt'), ...deceased, death })).toBe(longText);
  },
);
