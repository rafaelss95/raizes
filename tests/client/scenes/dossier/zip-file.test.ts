import { unzipSync } from 'fflate';
import { expect, test } from 'vitest';
import { zipFile } from '#source/client/scenes/dossier/zip-file';

const CONTENT = '123456789';

async function writtenFiles(names: ReadonlyArray<string>): Promise<ReadonlyArray<WrittenFile>> {
  const bytes = new TextEncoder().encode(CONTENT);
  const file = zipFile(
    'papers.zip',
    names.map((name) => ({ bytes, name })),
  );
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  return Object.entries(files).map(([name, content]) => [name, new TextDecoder().decode(content)]);
}

test('keeps the accents and the content of each file', () =>
  expect(writtenFiles(['Certidão.webp'])).resolves.toStrictEqual([['Certidão.webp', CONTENT]]));

test('gives two equal names different endings', () =>
  expect(writtenFiles(['é.webp', 'é.webp'])).resolves.toStrictEqual([
    ['é.webp', CONTENT],
    ['é (2).webp', CONTENT],
  ]));

type WrittenFile = readonly [string, string];
