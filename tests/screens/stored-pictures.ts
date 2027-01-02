import { copyFileSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

export const PICTURE_CACHE_FOLDER = 'node_modules/.cache/screens/pictures';
const STORED_FOLDER = 'tests/screenshots';
const BUILT_EXTENSION = '.png';
const STORED_EXTENSION = '.webp';
const TEXT_FILES = '**/*.txt';

export async function openPictures(): Promise<void> {
  rmSync(PICTURE_CACHE_FOLDER, { force: true, recursive: true });
  copyTexts(STORED_FOLDER, PICTURE_CACHE_FOLDER);
  await Promise.all(
    globSync(`**/*${STORED_EXTENSION}`, { cwd: STORED_FOLDER }).map(async (name) => {
      const path = join(PICTURE_CACHE_FOLDER, withExtension(name, BUILT_EXTENSION));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, await sharp(join(STORED_FOLDER, name)).png().toBuffer());
    }),
  );
}

export async function storePictures(): Promise<void> {
  copyTexts(PICTURE_CACHE_FOLDER, STORED_FOLDER);
  await Promise.all(
    globSync(`**/*${BUILT_EXTENSION}`, { cwd: PICTURE_CACHE_FOLDER }).map(async (name) => {
      const path = join(STORED_FOLDER, withExtension(name, STORED_EXTENSION));
      const picture = await sharp(join(PICTURE_CACHE_FOLDER, name))
        .webp({ effort: 4, lossless: true })
        .toBuffer();
      mkdirSync(dirname(path), { recursive: true });
      if (!isStored(path, picture)) {
        writeFileSync(path, picture);
      }
    }),
  );
}

function copyTexts(from: string, to: string): void {
  for (const name of globSync(TEXT_FILES, { cwd: from })) {
    mkdirSync(dirname(join(to, name)), { recursive: true });
    copyFileSync(join(from, name), join(to, name));
  }
}

function isStored(path: string, picture: Buffer): boolean {
  const [stored] = globSync(path);
  return stored != null && readFileSync(stored).equals(picture);
}

function withExtension(name: string, extension: string): string {
  return name.replace(/\.\w+$/u, extension);
}
