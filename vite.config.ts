import type { HtmlTagDescriptor, IndexHtmlTransformContext, Plugin } from 'vite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { familyOrNull } from '#source/client/family/family-file';
import { guestFamily } from '#source/client/guest/guest-family';
import { APP_START } from '#source/client/page/app-start';
import { pageHtml } from '#source/client/page/page-html';
import { THEME_START } from '#source/client/page/theme-start';
import { MANIFEST_FILE, webManifest } from '#source/client/page/web-manifest';
import { placeholderPage } from '#source/client/placeholder-page';

const CLIENT_FOLDER = fileURLToPath(new URL('source/client', import.meta.url));
const FAMILY_FILE = fileURLToPath(new URL('data/family.json', import.meta.url));
const GUEST_PAGE = join(CLIENT_FOLDER, 'guest/index.html');
const HOME_ICON_PATH = '/icons/apple-touch-icon.png';
const MARKUP_FOLDER = join(CLIENT_FOLDER, 'markup');
const BACKGROUND_PATTERN = /--background: (?<color>#\w+);/u;
const PAGE = join(CLIENT_FOLDER, 'index.html');

export default defineConfig({
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    rolldownOptions: { input: [PAGE, GUEST_PAGE] },
    target: 'safari17',
  },
  css: { lightningcss: { drafts: { customMedia: true } }, transformer: 'lightningcss' },
  logLevel: 'warn',
  plugins: [familyPage()],
  resolve: {
    alias: [
      { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
    ],
  },
  root: CLIENT_FOLDER,
});

function familyPage(): Plugin {
  return {
    generateBundle(): void {
      this.emitFile({
        fileName: MANIFEST_FILE,
        source: webManifest(lightBackground()),
        type: 'asset',
      });
    },
    name: 'family-page',
    transformIndexHtml: { handler: filledPage, order: 'pre' },
  };
}

function filledPage(
  _template: string,
  { filename }: IndexHtmlTransformContext,
): FilledPage | string {
  const family = existsSync(FAMILY_FILE) ? familyOrNull(readFileSync(FAMILY_FILE, 'utf8')) : null;
  if (family == null) {
    return placeholderPage();
  }
  const markup = readdirSync(MARKUP_FOLDER).map((file): readonly [string, string] => [
    basename(file, extname(file)),
    readFileSync(join(MARKUP_FOLDER, file), 'utf8'),
  ]);
  const homeIcon = readFileSync(join(CLIENT_FOLDER, 'public', HOME_ICON_PATH), 'base64');
  return {
    html: pageHtml(
      readFileSync(PAGE, 'utf8'),
      new Map(markup),
      filename === GUEST_PAGE ? guestFamily(family) : family,
    ).replace(HOME_ICON_PATH, `data:image/png;base64,${homeIcon}`),
    tags: [
      { children: THEME_START, injectTo: 'head', tag: 'script' },
      { children: APP_START, injectTo: 'head', tag: 'script' },
    ],
  };
}

function lightBackground(): string {
  const tokens = readFileSync(join(CLIENT_FOLDER, 'styles/tokens.css'), 'utf8');
  return BACKGROUND_PATTERN.exec(tokens)?.groups?.color ?? '';
}

type FilledPage = { readonly html: string; readonly tags: HtmlTagDescriptor[] };
