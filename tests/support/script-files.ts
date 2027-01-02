import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ScriptFile } from '#source/checks/syntax-tree';

const ROOT = join(import.meta.dirname, '../..');
const SCRIPT_PATTERN = /\.tsx?$/u;
const SOURCE_FOLDER = 'source';
const STYLE_PATTERN = /\.css$/u;

export function scriptFiles(): ReadonlyArray<ScriptFile> {
  return sourceFiles(SCRIPT_PATTERN);
}

export function styleFiles(): ReadonlyArray<ScriptFile> {
  return sourceFiles(STYLE_PATTERN);
}

function sourceFiles(pattern: RegExp): ReadonlyArray<ScriptFile> {
  return readdirSync(join(ROOT, SOURCE_FOLDER), { encoding: 'utf8', recursive: true }).flatMap(
    (name) => {
      const path = `${SOURCE_FOLDER}/${name.replaceAll('\\', '/')}`;
      return pattern.test(name) ? [{ path, text: readFileSync(join(ROOT, path), 'utf8') }] : [];
    },
  );
}
