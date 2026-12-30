import { expect, test } from 'vitest';
import { textWithoutPlaces } from '#source/client/panel/text-without-places';

const LAKE = 'Vila do Lago, SP, Brasil';
const PORT = 'Porto Novo, Coimbra, Portugal';

test.each([
  ['02/03/1900, às 6h, Vila do Lago/SP (livro 1)', LAKE, '02/03/1900, às 6h (livro 1)'],
  ['01/03/1919, Vila do Lago/SP: no civil, livro 1', LAKE, '01/03/1919: no civil, livro 1'],
  ['Antes de 1919, em Vila do Lago/SP', LAKE, 'Antes de 1919'],
  ['1793, na freguesia do Bosque, hoje Vila do Lago/SP', LAKE, '1793, na freguesia do Bosque'],
  ['Natural de Vila do Lago/SP (livro 1)', LAKE, '(livro 1)'],
  ['Natural de Vila do Lago/SP, onde foi batizada', LAKE, ''],
  ['Natural do Estado da Bahia, nascida em 1896', 'Bahia, Brasil', 'Nascida em 1896'],
  ['Por volta de 1940, natural da Bahia', 'Bahia, Brasil', 'Por volta de 1940'],
  ['1863, Igreja Paroquial de Porto Novo, Portugal, nº 3', PORT, '1863, Igreja Paroquial, nº 3'],
  ['1861, Porto Novo, Coimbra, Portugal', PORT, '1861'],
  ['1900, Alto da Vila do Lago/SP', LAKE, '1900, Alto da Vila do Lago/SP'],
  ['1900, Vila do Lago Azul/SP', LAKE, '1900, Vila do Lago Azul/SP'],
  ['1900 (cartório, Vila do Lago/SP)', LAKE, '1900 (cartório, Vila do Lago/SP)'],
])('takes the place out of %s', (text, place, rest) => {
  expect(textWithoutPlaces(text, [place])).toBe(rest);
});

test('takes every place out of a text and keeps a text without places', () => {
  const text = '24/12/2004, Bosque/SP; sepultado em Vila do Lago/SP';
  expect(textWithoutPlaces(text, ['Bosque, SP, Brasil', LAKE])).toBe('24/12/2004');
  expect(textWithoutPlaces(text, [])).toBe(text);
});
