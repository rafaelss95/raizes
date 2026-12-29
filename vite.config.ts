import type { HtmlTagDescriptor, Plugin } from 'vite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { familyOrNull } from '#source/client/family/family-file';
import { pageHtml } from '#source/client/page/page-html';
import { THEME_START } from '#source/client/page/theme-start';
import { placeholderPage } from '#source/client/placeholder-page';

const CLIENT_FOLDER = fileURLToPath(new URL('source/client', import.meta.url));
const FAMILY_FILE = fileURLToPath(new URL('data/family.json', import.meta.url));
const MARKUP_FOLDER = join(CLIENT_FOLDER, 'markup');

export default defineConfig({
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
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
  return { name: 'family-page', transformIndexHtml: { handler: filledPage, order: 'pre' } };
}

function filledPage(template: string): FilledPage | string {
  const family = existsSync(FAMILY_FILE) ? familyOrNull(readFileSync(FAMILY_FILE, 'utf8')) : null;
  if (family == null) {
    return placeholderPage();
  }
  const markup = readdirSync(MARKUP_FOLDER).map((file): readonly [string, string] => [
    basename(file, extname(file)),
    readFileSync(join(MARKUP_FOLDER, file), 'utf8'),
  ]);
  return {
    html: pageHtml(template, new Map(markup), family),
    tags: [{ children: THEME_START, injectTo: 'head', tag: 'script' }],
  };
}

type FilledPage = { readonly html: string; readonly tags: HtmlTagDescriptor[] };
