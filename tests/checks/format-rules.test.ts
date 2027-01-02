import { expect, test } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { formatProblems } from '#source/checks/format-rules';
import { familyWith } from '#tests/support/linked-family';
import { sampleDocument } from '#tests/support/scene-family';

const START = 'Person 1 of the family data';

function problemsWith(
  child: Partial<Person>,
  changes: Partial<Family> = {},
): ReadonlyArray<string> {
  return formatProblems({ ...familyWith({ child }), ...changes });
}

test.each([
  '02/03/1840',
  '1840, Porto/SP',
  'Março de 1840 (batismo)',
  'Por volta de 1840, natural de Porto/SP',
  'Antes de 02/03/1840 (inventário)',
  'Até março de 1840',
  'A partir de 1840',
  'Entre março de 1840 e 02/03/1841, Porto/SP',
  'Natural da ilha da Garça, Portugal',
  'Aniversário em 19/12 (informado pela família)',
])('accepts the birth %s', (birth) => expect(problemsWith({ birth })).toStrictEqual([]));

test.each([
  '03/1840',
  'Em 1840',
  'Em 1840 ou depois',
  '1840 ou antes',
  '25 ou 26/06/1840',
  'Porto/SP (registro)',
  'Do Porto, Portugal',
])('refuses the birth %s', (birth) =>
  expect(problemsWith({ birth })).toContain(`${START} writes the birth out of the format`),
);

test('accepts a death that tells the place alone', () =>
  expect(problemsWith({ death: 'Porto Seguro, Brasil (livro)' })).toStrictEqual([]));

test.each(['às 16:00', 'às 05h45', 'fl. 3', 'fls. 3', 'folha 3 verso', 'livro n. 1', 'N. Sra.'])(
  'refuses the shortened word of %s',
  (words) => {
    const text = `02/03/1840, ${words}`;
    const details = [{ label: 'Trabalho', text: `${text}.` }];
    const documents = [{ ...sampleDocument, location: text }];
    expect(problemsWith({ details, marriage: text }, { documents })).toStrictEqual([
      `${START} has a marriage with a shortened word or hour`,
      `${START} has a detail with a shortened word or hour`,
      'Document 1 of the family data shortens a word of its location',
    ]);
  },
);

test('asks for the final period of a detail that is no fact', () =>
  expect(problemsWith({ details: [{ label: 'Trabalho', text: 'Padeiro' }] })).toStrictEqual([
    `${START} has a detail without a final period`,
  ]));
