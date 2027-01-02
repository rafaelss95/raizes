import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ScriptFile } from '#source/checks/syntax-tree';

const ROOT = join(import.meta.dirname, '../..');
const SCRIPT_PATTERN = /\.tsx?$/u;
const SOURCE_FOLDER = 'source';

export function scriptFiles(): ReadonlyArray<ScriptFile> {
  return readdirSync(join(ROOT, SOURCE_FOLDER), { encoding: 'utf8', recursive: true }).flatMap(
    (name) => {
      const path = `${SOURCE_FOLDER}/${name.replaceAll('\\', '/')}`;
      return SCRIPT_PATTERN.test(name)
        ? [{ path, text: readFileSync(join(ROOT, path), 'utf8') }]
        : [];
    },
  );
}
