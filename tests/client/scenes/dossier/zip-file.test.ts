import { expect, test } from 'vitest';
import { zipFile } from '#source/client/scenes/dossier/zip-file';

const CHECKSUM_PLACE = 14;
const KNOWN_CHECKSUM = 3_421_780_262;
const DIRECTORY_COUNT_FROM_END = 12;

async function bytesOf(names: ReadonlyArray<string>): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode('123456789');
  const file = zipFile(
    'papers.zip',
    names.map((name) => ({ bytes, name })),
  );
  return new Uint8Array(await file.arrayBuffer());
}

test('writes the checksum and the content of each file', async () => {
  const written = await bytesOf(['a.webp']);
  const view = new DataView(written.buffer);
  expect(view.getUint32(CHECKSUM_PLACE, true)).toBe(KNOWN_CHECKSUM);
  expect(new TextDecoder().decode(written)).toContain('a.webp123456789');
});

test('counts the files and gives two equal names different endings', async () => {
  const written = await bytesOf(['é.webp', 'é.webp']);
  const view = new DataView(written.buffer);
  expect(view.getUint16(written.length - DIRECTORY_COUNT_FROM_END, true)).toBe(2);
  expect(new TextDecoder().decode(written)).toContain('é (2).webp');
});
