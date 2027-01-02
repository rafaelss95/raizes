import type { HtmlTagDescriptor, IndexHtmlTransformContext, Plugin, Rolldown } from 'vite';
import react from '@vitejs/plugin-react';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Family } from '#source/client/family/family-types';
import type { BuiltChunk } from '#source/client/page/opening-files';
import { calendarFamilyFile } from '#source/client/calendar/calendar-family-file';
import { accessRulesFile } from '#source/client/family/access-rules-file';
import { lockedDocument } from '#source/client/family/locked-document';
import {
  familyWithoutTexts,
  guestTextsFile,
  readingTextsFile,
  withoutReadingTexts,
} from '#source/client/family/reading-texts';
import { memberFamily } from '#source/client/family/reserved-documents';
import { guestFamily } from '#source/client/guest/guest-family';
import { treeNewsFile } from '#source/client/guest/tree-news-file';
import { APP_START } from '#source/client/page/app-start';
import { EARLY_PRESS_START } from '#source/client/page/early-press-start';
import { FAILURE_START } from '#source/client/page/failure-start';
import { openingFiles } from '#source/client/page/opening-files';
import { openingStart } from '#source/client/page/opening-start';
import { pageHtml } from '#source/client/page/page-html';
import { pageJson } from '#source/client/page/page-json';
import { TEXT_SIZE_START } from '#source/client/page/text-size-start';
import { THEME_START } from '#source/client/page/theme-start';
import { MANIFEST_FILE, webManifest } from '#source/client/page/web-manifest';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { familyFromFile } from '#source/family-file/computed-family';
import {
  ACCESS_RULES_FILE,
  CALENDAR_FAMILY_FILE,
  documentTextsFile,
  GUEST_TEXTS_FILE,
  INQUIRIES_FILE,
  READING_TEXTS_FILE,
  SEARCHES_FILE,
  SITE_VERSION_FILE,
  TREE_NEWS_FILE,
  TREE_WATCH_FILE,
} from '#source/infrastructure/access-rules';
import { pageWriter } from '#source/site-build/page-writer';

const CLIENT_FOLDER = fileURLToPath(new URL('source/client', import.meta.url));
const EMPTY_LIST = '[]';
const FAMILY_FILE =
  process.env.FAMILY_FILE ?? fileURLToPath(new URL('data/family.json', import.meta.url));
const GUEST_PAGE = join(CLIENT_FOLDER, 'guest/index.html');
const HEAD_END = '</head>';
const HOME_ICON_PATH = '/icons/apple-touch-icon.png';
const BODY_WRITER = join(CLIENT_FOLDER, 'page/page-body.tsx');
const PLACEHOLDER_WRITER = join(CLIENT_FOLDER, 'page/placeholder-page.tsx');
const BACKGROUND_PATTERN = /--background: (?<color>#\w+);/u;
const PAGE = join(CLIENT_FOLDER, 'index.html');
const VERSION_MARK = 'site-version';
const START_FILE = join(CLIENT_FOLDER, 'main.ts');
const PAGE_PATTERN = /\.(?:css|html)$/u;
const sourceAliases = [
  { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
] as const;
const firstScreenGroup = {
  name: 'first-screen',
  tags: ['$initial'],
  test: (id: string): boolean => id !== START_FILE && !PAGE_PATTERN.test(id),
} as const;

export default defineConfig({
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    rolldownOptions: {
      input: [PAGE, GUEST_PAGE],
      output: {
        codeSplitting: { groups: [{ ...firstScreenGroup, tags: [...firstScreenGroup.tags] }] },
      },
    },
    target: 'safari17',
  },
  css: { lightningcss: { drafts: { customMedia: true } }, transformer: 'lightningcss' },
  logLevel: 'warn',
  plugins: [
    react(),
    familyPage(),
    firstVisitPlugin(),
    siteVersionPlugin(),
    treeNewsPlugin(),
    treeWatchPlugin(),
    accessRulesPlugin(),
    searchesPlugin(),
  ],
  resolve: { alias: [...sourceAliases] },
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

function accessRulesPlugin(): Plugin {
  return {
    generateBundle(): void {
      const family = storedFamily();
      if (family == null) {
        return;
      }
      this.emitFile({
        fileName: ACCESS_RULES_FILE,
        source: accessRulesFile(family),
        type: 'asset',
      });
      this.emitFile({
        fileName: CALENDAR_FAMILY_FILE,
        source: calendarFamilyFile(family),
        type: 'asset',
      });
      this.emitFile({
        fileName: READING_TEXTS_FILE,
        source: readingTextsFile(family.documents),
        type: 'asset',
      });
      this.emitFile({
        fileName: GUEST_TEXTS_FILE,
        source: guestTextsFile(guestFamily(family)),
        type: 'asset',
      });
      for (const document of family.documents) {
        const texts = {
          locked: pageJson(lockedDocument(document)),
          open: pageJson(withoutReadingTexts(document)),
        };
        this.emitFile({
          fileName: documentTextsFile(document.id),
          source: JSON.stringify(texts),
          type: 'asset',
        });
      }
    },
    name: 'access-rules',
  };
}

function builtChunks(bundle: Rolldown.OutputBundle): ReadonlyArray<BuiltChunk> {
  return Object.values(bundle).flatMap((file) =>
    file.type === 'chunk'
      ? [
          {
            facadeModuleId: file.facadeModuleId,
            fileName: file.fileName,
            imports: file.imports,
            isEntry: file.isEntry,
            styles: [...(file.viteMetadata?.importedCss ?? [])],
          },
        ]
      : [],
  );
}

function homeIconHtml(): string {
  const icon = readFileSync(join(CLIENT_FOLDER, 'public', HOME_ICON_PATH), 'base64');
  return `<link rel="apple-touch-icon" href="data:image/png;base64,${icon}" />`;
}

function firstVisitPlugin(): Plugin {
  return {
    name: 'first-visit',
    transformIndexHtml: {
      handler: (html, { bundle }): FilledPage | string => {
        const files = bundle == null ? [] : openingFiles(builtChunks(bundle));
        const addresses = files.map((file) => `/${file}`);
        return addresses.length === 0
          ? html
          : {
              html: html.replace(HEAD_END, `${homeIconHtml()}${HEAD_END}`),
              tags: [
                { children: openingStart(addresses), injectTo: 'head-prepend', tag: 'script' },
              ],
            };
      },
      order: 'post',
    },
  };
}

function treeNewsPlugin(): Plugin {
  return {
    generateBundle(): void {
      const family = storedFamily();
      const source = family == null ? EMPTY_LIST : treeNewsFile(family);
      this.emitFile({ fileName: TREE_NEWS_FILE, source, type: 'asset' });
    },
    name: 'tree-news',
  };
}

function siteVersion(): string {
  const { WORKERS_CI_COMMIT_SHA: commit } = process.env;
  return commit ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}

function siteVersionPlugin(): Plugin {
  return {
    generateBundle(): void {
      this.emitFile({ fileName: SITE_VERSION_FILE, source: siteVersion(), type: 'asset' });
    },
    name: 'site-version',
  };
}

function treeWatchPlugin(): Plugin {
  return {
    generateBundle(): void {
      const family = storedFamily();
      if (family != null) {
        this.emitFile({ fileName: TREE_WATCH_FILE, source: treeWatchFile(family), type: 'asset' });
      }
    },
    name: 'tree-watch',
  };
}

function searchesPlugin(): Plugin {
  return {
    generateBundle(): void {
      const { inquiries = [], searches = [] } = storedFamily() ?? {};
      for (const [fileName, list] of [
        [INQUIRIES_FILE, inquiries],
        [SEARCHES_FILE, searches],
      ] as const) {
        this.emitFile({ fileName, source: JSON.stringify(list), type: 'asset' });
      }
    },
    name: 'research-searches',
  };
}

function storedFamily(): Family | null {
  return existsSync(FAMILY_FILE) ? familyFromFile(readFileSync(FAMILY_FILE, 'utf8')) : null;
}

async function filledPage(
  _template: string,
  { filename }: IndexHtmlTransformContext,
): Promise<FilledPage | string> {
  const family = storedFamily();
  if (family == null) {
    const { placeholderPageHtml } = await pageWriter<PlaceholderWriter>(PLACEHOLDER_WRITER);
    return placeholderPageHtml();
  }
  const shownFamily =
    filename === GUEST_PAGE ? familyWithoutTexts(guestFamily(family)) : memberFamily(family);
  const { pageBodyHtml } = await pageWriter<BodyWriter>(BODY_WRITER);
  return {
    html: pageHtml(readFileSync(PAGE, 'utf8'), pageBodyHtml(shownFamily), shownFamily).replace(
      VERSION_MARK,
      siteVersion(),
    ),
    tags: [
      { children: THEME_START, injectTo: 'head', tag: 'script' },
      { children: TEXT_SIZE_START, injectTo: 'head', tag: 'script' },
      { children: APP_START, injectTo: 'head', tag: 'script' },
      { children: EARLY_PRESS_START, injectTo: 'head', tag: 'script' },
      { children: FAILURE_START, injectTo: 'head', tag: 'script' },
    ],
  };
}

function lightBackground(): string {
  const tokens = readFileSync(join(CLIENT_FOLDER, 'styles/tokens.css'), 'utf8');
  return BACKGROUND_PATTERN.exec(tokens)?.groups?.color ?? '';
}

type BodyWriter = { pageBodyHtml: (family: Family) => string };

type FilledPage = { html: string; tags: HtmlTagDescriptor[] };

type PlaceholderWriter = { placeholderPageHtml: () => string };
