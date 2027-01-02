import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { drawingHtml, iconHtml, iconShape } from '#source/client/icons/icon';

const CLIENT_FOLDER = fileURLToPath(new URL('../../../source/client', import.meta.url));
const PATHS_FILE = join('design-system', 'icon-paths.ts');
const SCRIPT_PATTERN = /\.tsx?$/u;
const names = ['back', 'clip', 'close', 'forward', 'pencil', 'people', 'search'] as const;

test('draws an icon in its usual size unless asked for another', () => {
  expect(iconHtml('close')).toContain('height="18"');
  expect(iconHtml('close', { className: 'lago' })).toContain('lago');
  expect(iconHtml('close', { size: 16 })).toContain('height="16"');
});

test('draws any shape in the same frame', () =>
  expect(drawingHtml(iconShape('back'), { size: 20, width: 2 })).toBe(iconHtml('back')));

test.each(names)('draws the %s icon in one file only', (name) => {
  const files = readdirSync(CLIENT_FOLDER, { encoding: 'utf8', recursive: true }).filter((file) =>
    SCRIPT_PATTERN.test(file),
  );
  const repeated = files.filter((file) =>
    readFileSync(join(CLIENT_FOLDER, file), 'utf8').includes(`'${iconPaths[name]}'`),
  );
  expect(repeated).toStrictEqual([PATHS_FILE]);
});
