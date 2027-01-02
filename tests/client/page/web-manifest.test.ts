import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { webManifest } from '#source/client/page/web-manifest';
import { isOpenToGuests } from '#source/infrastructure/guest-files';

const BACKGROUND = 'white';
const ICON_COUNT = 2;
const ICON_PATTERN = /\/icons\/[\w-]+\.png/gu;
const PUBLIC_FOLDER = fileURLToPath(new URL('../../../source/client/public', import.meta.url));

test('opens the first page as an app', () => {
  expect(JSON.parse(webManifest(BACKGROUND))).toMatchObject({
    background_color: BACKGROUND,
    display: 'standalone',
    scope: '/',
    start_url: '/',
  });
  expect(isOpenToGuests('/manifest.webmanifest')).toBe(true);
});

test('names icons that exist and that a guest may open', () => {
  const paths = [...webManifest(BACKGROUND).matchAll(ICON_PATTERN)].map(([path]) => path);
  expect(paths).toHaveLength(ICON_COUNT);
  expect(paths.every((path) => existsSync(`${PUBLIC_FOLDER}${path}`))).toBe(true);
  expect(paths.every((path) => isOpenToGuests(path))).toBe(true);
});
