import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FOLDER = resolve('node_modules/.cache/screens');
const CONFIGURATION_FILE = `${FOLDER}/fonts.xml`;
const fontFolders = ['inter', 'noto-serif'].map((name) =>
  resolve('node_modules/@expo-google-fonts', name),
);
const familyNames = [
  ['sans-serif', 'Inter'],
  ['serif', 'Noto Serif'],
  ['monospace', 'Inter'],
  ['Georgia', 'Noto Serif'],
] as const;

export function screenFontsFile(): string {
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(
    CONFIGURATION_FILE,
    [
      '<?xml version="1.0"?>',
      '<!DOCTYPE fontconfig SYSTEM "fonts.dtd">',
      '<fontconfig>',
      fontFolders.map((folder) => `<dir>${folder}</dir>`),
      `<cachedir>${FOLDER}/fonts</cachedir>`,
      familyNames.map(
        ([name, family]) =>
          `<match target="pattern"><test name="family"><string>${name}</string></test><edit name="family" mode="prepend" binding="strong"><string>${family}</string></edit></match>`,
      ),
      '</fontconfig>',
    ]
      .flat()
      .join('\n'),
  );
  return CONFIGURATION_FILE;
}
