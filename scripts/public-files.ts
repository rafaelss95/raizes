import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { ScriptFile } from '#source/checks/syntax-tree';

const ENCRYPTED_PATTERN = /^(?:data\/|source\/client\/public\/documents\/|toolkit\.secret\.json$)/u;
const PICTURE_PATTERN = /\.(?:ico|jpg|png|webp)$/u;

export function publicFiles(): ReadonlyArray<ScriptFile> {
  const { stdout } = spawnSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8' },
  );
  return stdout
    .split('\0')
    .flatMap((path) =>
      path.length === 0 ||
      ENCRYPTED_PATTERN.test(path) ||
      PICTURE_PATTERN.test(path) ||
      !existsSync(path)
        ? []
        : [{ path, text: readFileSync(path, 'utf8') }],
    );
}
