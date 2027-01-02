import { expect, test } from 'vitest';
import type { WrittenMoment } from '#source/client/family/written-moment';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { momentText, yearText } from '#source/client/texts/written-moment-texts';

function knownMoment(text: string): WrittenMoment {
  const moment = momentIn(text);
  if (moment == null) {
    throw new TypeError('The text tells no moment.');
  }
  return moment;
}

test.each([
  ['02/03/1901, Porto (certidão)', '02/03/1901', '1901'],
  ['1901, Porto', '1901', '1901'],
  ['março/1901', 'março de 1901', '1901'],
  ['Março de 1901', 'março de 1901', '1901'],
  ['03/1901', 'março de 1901', '1901'],
  ['Em 1901', '1901', '1901'],
  ['Em casa, em 02/03/1901', '02/03/1901', '1901'],
  ['Por volta de março de 1901', 'por volta de março de 1901', '~1901'],
  ['~1901', 'por volta de 1901', '~1901'],
  ['Antes de 02/03/1901 (carta)', 'antes de 02/03/1901', 'até 1901'],
  ['Até 1901', 'antes de 1901', 'até 1901'],
  ['Em 02/03/1901 ou antes', 'antes de 02/03/1901', 'até 1901'],
  ['Depois de 1901', 'depois de 1901', 'após 1901'],
  ['Em 1901 ou depois (testamento)', 'depois de 1901', 'após 1901'],
  ['Entre 1901 e 04/05/1903', 'entre 1901 e 04/05/1903', '1901 a 1903'],
  ['25 ou 26/06/1901, Porto', 'entre 25/06/1901 e 26/06/1901', '1901'],
  ['Entre 11 e 14/03/1901', 'entre 11/03/1901 e 14/03/1901', '1901'],
  ['Década de 1850', 'entre 1850 e 1859', '1850 a 1859'],
])('reads "%s" the same way everywhere', (text, told, year) => {
  const moment = knownMoment(text);
  expect([momentText(moment), yearText(moment)]).toStrictEqual([told, year]);
});

test.each(['', 'Natural do Porto', 'Porto/PT, termo 1901', 'Outono/1901', 'Porto (em 1901)'])(
  'finds no date in "%s"',
  (text) => expect(momentIn(text)).toBeNull(),
);

test('reads each text once', () => {
  const text = '12/03/1901';
  expect(momentIn(text)).not.toBeNull();
  expect(momentIn(text)).toBe(momentIn(text));
});

test('knows the last year of a limit before and the first one of the others', () => {
  const years = ['Antes de 1901', 'Entre 1901 e 1903'].map((text) => yearOf(knownMoment(text)));
  expect(years.join(' ')).toBe('1901 1901');
});
