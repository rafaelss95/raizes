import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { siteFiles } from '#source/checks/site-files';

test('reads every file of a folder, with its path from the folder', () => {
  const folder = mkdtempSync(join(tmpdir(), 'site-files-'));
  mkdirSync(join(folder, 'icons'));
  writeFileSync(join(folder, 'robots.txt'), 'robots');
  writeFileSync(join(folder, 'icons', 'icon.png'), 'icon');
  const files = siteFiles(folder);
  rmSync(folder, { force: true, recursive: true });
  expect(files).toStrictEqual([
    { content: Buffer.from('icon'), path: 'icons/icon.png' },
    { content: Buffer.from('robots'), path: 'robots.txt' },
  ]);
});
