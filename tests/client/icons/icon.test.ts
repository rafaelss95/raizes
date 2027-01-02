import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { drawingHtml, iconHtml, iconShape } from '#source/client/icons/icon';

const clientFolder = fileURLToPath(new URL('../../../source/client', import.meta.url));
const ICON_FILE = join('icons', 'icon.ts');
const names = ['back', 'clip', 'close', 'forward', 'pencil'] as const;

test('draws an icon in its usual size unless asked for another', () => {
  expect(iconHtml('close')).toContain('height="18"');
  expect(iconHtml('close', { className: 'lago' })).toContain('lago');
  expect(iconHtml('close', { size: 16 })).toContain('height="16"');
});

test('draws any shape in the same frame', () =>
  expect(drawingHtml(iconShape('back'), { size: 20, width: 2 })).toBe(iconHtml('back')));

test.each(names)('draws the %s icon in one file only', (name) => {
  const files = readdirSync(clientFolder, { encoding: 'utf8', recursive: true }).filter(
    (file) => file.endsWith('.ts') && file !== ICON_FILE,
  );
  const repeated = files.filter((file) =>
    readFileSync(join(clientFolder, file), 'utf8').includes(iconShape(name)),
  );
  expect(repeated).toStrictEqual([]);
});
