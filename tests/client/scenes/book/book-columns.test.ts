import { expect, test } from 'vitest';
import { writeColumns } from '#source/client/scenes/book/book-columns';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';

test('keeps a name whole beside a long list of pages', async () => {
  const writer = await createdWriter();
  const pageNumbers = Array.from({ length: 30 }, (_item, index) => String(index + 100));
  writeColumns(writer, [{ end: pageNumbers.join(', '), id: 'grandfather', name: 'Gil Lago' }]);
  const [page = ''] = await pageTexts(await writer.finish('Sample'));
  const lines = page.split('\n');
  expect(lines).toContain('Gil Lago');
  expect(lines.filter((line) => line.startsWith('1')).length).toBeGreaterThan(1);
  expect(page).toContain('129');
});
