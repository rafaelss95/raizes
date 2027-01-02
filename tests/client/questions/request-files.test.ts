import { unzipSync } from 'fflate';
import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { ResearchLog } from '#source/client/questions/research-log';
import { setFamily } from '#source/client/family/family-store';
import { SearchOutcome } from '#source/client/family/family-types';
import { requestZip } from '#source/client/questions/request-files';
import { requestPlan } from '#source/client/questions/request-plan';
import { requestFileTexts } from '#source/client/texts/request-texts';
import { MissingPictureError } from '#source/errors/missing-picture-error';
import { questionFamily } from '#tests/support/question-family';
import { sampleDocument } from '#tests/support/scene-family';

const CREATED_AT = '2026-01-02T00:00:00Z';
const EMPTY_TEXT = 'Livro 1, imagens 1 a 9, sem o nome.';
const decoder = new TextDecoder();
const TODAY = new Date('2026-03-04T12:00:00Z');
const letter: FamilyDocument = {
  ...sampleDocument,
  address: '',
  id: 'letter',
  ownerIds: ['grandfather'],
  title: 'Old letter',
};
const log: ResearchLog = {
  requests: new Map(),
  searches: [
    {
      createdAt: CREATED_AT,
      outcome: SearchOutcome.CLUE,
      personIds: ['grandfather'],
      text: 'Ver o livro 2, causa da morte.',
    },
    {
      address: 'https://example.test/book',
      createdAt: CREATED_AT,
      outcome: SearchOutcome.EMPTY,
      personIds: ['grandfather'],
      text: EMPTY_TEXT,
    },
  ],
};

beforeEach(() => {
  const withLiving = { ...letter, id: 'mixed', people: ['father'], title: 'With the living' };
  setFamily({ ...questionFamily(), documents: [letter, withLiving] });
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('picture')));
});

async function filesOf(): Promise<ReadonlyMap<string, string>> {
  const files = unzipSync(await requestZip(requestPlan(log).next, TODAY));
  return new Map(Object.entries(files).map(([name, bytes]) => [name, decoder.decode(bytes)]));
}

function textOf(files: ReadonlyMap<string, string>, ending: string): string {
  return [...files].flatMap(([name, text]) => (name.endsWith(ending) ? [text] : [])).join('\n');
}

test('puts one folder for each question, in the order of the guide', async () => {
  const files = await filesOf();
  const guide = textOf(files, requestFileTexts.guide);
  const folders = [...files.keys()].flatMap((name) => name.split(`/${requestFileTexts.item}`, 1));
  const numbered = folders.filter((name) => /^\d{2}-[a-z-]+$/u.test(name));
  expect(numbered).toStrictEqual([
    '01-quem-eram-os-pais-de-ivo-lago',
    '02-quando-e-onde-gil-lago-filho-nasceu',
    '03-who-was-rui',
  ]);
  for (const folder of numbered) {
    expect(guide).toContain(folder);
  }
  expect(guide).toContain(TODAY.toISOString());
});

test('gives a list of answers to fill in', async () => {
  const answers = textOf(await filesOf(), requestFileTexts.answers);
  expect(JSON.parse(answers)).toMatchObject([
    { personIds: ['elder'], text: '' },
    { personIds: ['grandfather'], text: '' },
    { personIds: ['alone'], text: '' },
  ]);
});

test('tells what was searched, without a word about health', async () => {
  const text = textOf(await filesOf(), requestFileTexts.item);
  expect(text).toContain(EMPTY_TEXT);
  expect(text).toContain('https://example.test/book');
  expect(text).toContain('Ver o livro 2,');
  expect(text).not.toContain('causa da morte');
});

test('sends the pictures of papers that cite nobody alive', async () => {
  const files = await filesOf();
  const names = [...files.keys()].filter((name) => name.endsWith('.webp'));
  expect(names).toStrictEqual([
    '02-quando-e-onde-gil-lago-filho-nasceu/Old letter.webp',
    '02-quando-e-onde-gil-lago-filho-nasceu/Old letter 2.webp',
  ]);
});

test('fails when a picture does not come', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 404 })));
  await expect(filesOf()).rejects.toThrow(MissingPictureError);
});
