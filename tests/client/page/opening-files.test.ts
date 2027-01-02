import { expect, test } from 'vitest';
import { openingFiles } from '#source/client/page/opening-files';

const chunk = { facadeModuleId: null, imports: [], isEntry: false, styles: [] };
const page = { ...chunk, fileName: 'page.js', imports: ['shared.js'], isEntry: true };
const shared = { ...chunk, fileName: 'shared.js' };
const film = {
  ...chunk,
  facadeModuleId: '/site/source/client/scenes/opening/opening-film.ts',
  fileName: 'film.js',
  imports: ['shared.js', 'motion.js'],
  styles: ['film.css'],
};
const motion = { ...chunk, fileName: 'motion.js', imports: ['react.js', 'film.js'] };
const react = { ...chunk, fileName: 'react.js' };
const book = { ...chunk, facadeModuleId: '/site/book.ts', fileName: 'book.js' };
const chunks = [page, shared, film, motion, react, book] as const;

test('finds all that the film needs and the page does not have', () =>
  expect(openingFiles(chunks)).toStrictEqual(['film.css', 'film.js', 'motion.js', 'react.js']));

test('finds nothing when the film is part of the page', () =>
  expect(openingFiles([{ ...page, imports: ['film.js'] }, film])).toStrictEqual([]));
