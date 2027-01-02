import { existsSync, readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import type { LazyPart, StartPart } from '#source/client/app/lazy-parts';
import type { PageActions } from '#source/client/app/page-actions';
import type { messageState as MessageState } from '#source/client/controls/message-state';
import { readingTexts, withoutReadingTexts } from '#source/client/family/reading-texts';
import { lazyPartsTexts } from '#source/client/texts/lazy-parts-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import { passTime } from '#tests/client/scenes/fakes/fake-page';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const partFiles = ['page-parts', 'panel-parts', 'surface-parts', 'tool-parts', 'view-parts'].map(
  (name) => `client/app/${name}`,
);
const PART_PATTERN = /import\('#source\/(?<file>[^']+)'\)(?<rest>.*?)windowName:/gsu;
const IMPORT_PATTERN = /(?:^import (?!type)[^;]*?from |import\()'#source\/(?<file>[^']+)'/gmu;
const READING_PATTERN =
  /\b(?:modernText|passages|summaryLinks|todayText)\b|import \{[^}]*\bdocumentText\b/u;
const SCRIPT_END_PATTERN = /\.\w+$/u;
const SLOW_TIME = 500;
const answers = {
  texts: (): Response => Response.json({ documents: [readingTexts(sampleDocument)] }),
};
const textCarriers = new Set([
  'checks/document-record-rules',
  'client/family/document-text',
  'client/family/family-types',
  'client/family/family-without',
  'client/family/locked-document',
  'client/family/read-document',
  'client/family/reading-texts',
  'client/family/reading-texts-client',
  'client/proposals/proposal-reading',
  'client/tree-changes/changed-family',
]);
const textParts = [
  'openArchive',
  'openBook',
  'openCompare',
  'openCorrection',
  'openDocument',
  'openDossier',
  'openGlossary',
  'openKinship',
  'openStories',
  'openSuggestions',
  'showFileExport',
  'showFoundDocuments',
] as const satisfies ReadonlyArray<keyof PageActions>;
const sources = new Map<string, string>();
const listedParts = partFiles.flatMap((file): ReadonlyArray<ListedPart> =>
  [...sourceOf(file).matchAll(PART_PATTERN)].map(({ groups }) => ({
    file: groups?.file ?? '',
    isWaiting: groups?.rest?.includes('needsTexts: true') === true,
  })),
);

async function pressOnNewPage(name: TextPart): Promise<PressedPage> {
  vi.resetModules();
  const { startParts } = await import('#source/client/app/lazy-parts');
  const { pageAction, registerPageActions } = await import('#source/client/app/page-actions');
  const { pageParts } = await import('#source/client/app/page-parts');
  const { messageState } = await import('#source/client/controls/message-state');
  const { family } = await import('#source/client/family/family-store');
  const { setBuiltFamily } = await import('#source/client/tree-changes/changes-store');
  const { startSampleControls } = await import('#tests/client/controls/fakes/started-controls');
  startSampleControls();
  showAddress('');
  const documents = [withoutReadingTexts(sampleDocument)];
  setBuiltFamily({ ...sceneFamily, documents }, { entries: [], failure: null });
  const seen: string[] = [];
  const part: LazyPart | undefined = pageParts.find(({ actions }) =>
    actions.some((action) => action === name),
  );
  const open = (): void => {
    seen.push(family().documents.at(0)?.modernText ?? '');
  };
  const start = (): void => registerPageActions({ [name]: open });
  startParts(
    part == null ? [] : [{ ...part, load: (): Promise<StartPart> => Promise.resolve(start) }],
    vi.fn<() => void>(),
  );
  Reflect.apply(pageAction(name), undefined, []);
  return { messageState, seen };
}

function hastyParts(): ReadonlyArray<string> {
  const files = new Set(listedParts.map(({ file }) => file));
  return listedParts.flatMap(({ file, isWaiting }) =>
    isWaiting ? [] : readersFrom(file, files).map((reader) => `${file} reads through ${reader}`),
  );
}

function pathOf(file: string): string {
  const [name = ''] = file.split('?');
  const path = `source/${name}`;
  const scriptPath = existsSync(`${path}.tsx`) ? `${path}.tsx` : `${path}.ts`;
  return SCRIPT_END_PATTERN.test(name) ? path : scriptPath;
}

function readersFrom(first: string, otherParts: ReadonlySet<string>): ReadonlyArray<string> {
  const files = new Set([first]);
  for (const file of files) {
    for (const { groups } of sourceOf(file).matchAll(IMPORT_PATTERN)) {
      if (groups?.file == null || otherParts.has(groups.file)) {
        continue;
      }
      files.add(groups.file);
    }
  }
  return [...files].filter(
    (file) => !textCarriers.has(file) && READING_PATTERN.test(sourceOf(file)),
  );
}

function sourceOf(file: string): string {
  const known = sources.get(file) ?? readFileSync(pathOf(file), 'utf8');
  sources.set(file, known);
  return known;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each(textParts)('%s waits for the texts of the documents', async (name) => {
  const { promise, resolve } = Promise.withResolvers<null>();
  vi.stubGlobal('fetch', async (): Promise<Response> => {
    await promise;
    return answers.texts();
  });
  const { messageState, seen } = await pressOnNewPage(name);
  await passTime(SLOW_TIME);
  expect(seen).toStrictEqual([]);
  expect(messageState.current().notice.text).toBe(lazyPartsTexts.opening);
  resolve(null);
  await vi.waitFor(() => expect(seen).toStrictEqual([sampleDocument.modernText]));
});

test.each(textParts)('%s opens after the network comes back', async (name) => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  const { messageState, seen } = await pressOnNewPage(name);
  await passTime(0);
  expect(seen).toStrictEqual([]);
  expect(messageState.current().notice.text).toBe(lazyPartsTexts.failure);
  vi.stubGlobal('fetch', () => Promise.resolve(answers.texts()));
  messageState.current().notice.undo?.();
  await passTime(0);
  expect(seen).toStrictEqual([sampleDocument.modernText]);
});

test.each([
  ['guest', '/api/documents/guest-texts'],
  ['family', '/api/documents/texts'],
])('asks for the texts of the page of a %s', async (access, path) => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', (address: string) => {
    asked.push(address);
    return Promise.resolve(answers.texts());
  });
  vi.resetModules();
  vi.stubGlobal('document', { documentElement: { dataset: { access } } });
  const { loadReadingTexts } = await import('#source/client/family/reading-texts-client');
  await loadReadingTexts();
  expect(asked).toStrictEqual([path]);
});

test('leaves the explanation to the notice of a session that ended', async () => {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({}, { status: HttpStatus.UNAUTHORIZED })),
  );
  const { messageState, seen } = await pressOnNewPage('openArchive');
  await passTime(0);
  expect(seen).toStrictEqual([]);
  expect(messageState.current().notice.text).not.toBe(lazyPartsTexts.failure);
});

test('makes every part that reads a document wait for the texts', () => {
  expect(listedParts.length).toBeGreaterThan(textParts.length);
  expect(hastyParts()).toStrictEqual([]);
});

type ListedPart = { file: string; isWaiting: boolean };

type PressedPage = { messageState: typeof MessageState; seen: ReadonlyArray<string> };

type TextPart = (typeof textParts)[number];
