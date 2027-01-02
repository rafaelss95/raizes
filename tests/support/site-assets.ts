import type { Family } from '#source/client/family/family-types';
import type { Environment } from '#source/infrastructure/cloudflare';
import { treeWatchFile } from '#source/client/tree-watch/tree-watch-file';
import { sampleFamily } from '#tests/support/sample-family';

const LOCKED_RECORD = '{"access":"locked","id":"record"}';
const OPEN_RECORD = '{"id":"record","passages":[],"title":"Secret"}';
export const GUEST_TEXTS = '{"documents":[{"id":"letter"}]}';
export const LOCKED_LETTER = '{"access":"locked","id":"letter"}';
export const OPEN_LETTER = '{"id":"letter","passages":[],"title":"Old letter"}';
const HOME_PAGE = `<html>${LOCKED_RECORD}${OPEN_LETTER}</html>`;
const READING_TEXTS = [
  '{"id":"letter","modernText":"What the letter says","passages":[]}',
  '{"id":"record","modernText":"What the record says","passages":[]}',
].join('\n');
const update = { createdAt: '2026-03-04T12:00:00Z', title: 'News' };
const rules = {
  branchesByPerson: {
    aunt: ['north'],
    child: ['north', 'south'],
    father: ['north'],
    grandfather: ['north'],
    mother: ['south'],
  },
  documents: [
    {
      files: ['doc-90'],
      id: 'record',
      isOpenToGuests: false,
      isReserved: true,
      ownerIds: [],
      people: ['child', 'mother'],
    },
    {
      files: ['doc-02'],
      id: 'letter',
      isOpenToGuests: true,
      isReserved: false,
      ownerIds: ['grandfather'],
      people: ['grandfather'],
    },
  ],
  peopleBySubject: { guess: ['aunt', 'father'], mixed: ['aunt', 'mother'] },
  updates: [
    { documentId: null, people: [], update: { ...update, id: 'general' } },
    { documentId: null, people: ['father'], update: { ...update, id: 'north' } },
    { documentId: null, people: ['mother'], update: { ...update, id: 'south' } },
    { documentId: 'record', people: ['child', 'mother'], update: { ...update, id: 'record' } },
    { documentId: 'letter', people: ['grandfather'], update: { ...update, id: 'letter' } },
  ],
};

export function siteAssets(
  news: ReadonlyArray<object> = [],
  watched: Family = sampleFamily,
): Environment['ASSETS'] {
  const files = new Map([
    ['/', HOME_PAGE],
    ['/access-rules.json', JSON.stringify(rules)],
    ['/document-texts/all.jsonl', READING_TEXTS],
    ['/document-texts/guests.json', GUEST_TEXTS],
    ['/document-texts/letter.json', JSON.stringify({ locked: LOCKED_LETTER, open: OPEN_LETTER })],
    ['/document-texts/record.json', JSON.stringify({ locked: LOCKED_RECORD, open: OPEN_RECORD })],
    ['/documents/doc-02.webp', 'letter picture'],
    ['/documents/doc-90.webp', 'record picture'],
    ['/email-news.json', JSON.stringify(news)],
    ['/tree-watch.json', treeWatchFile(watched)],
  ]);
  return {
    fetch: ({ url }: Request): Promise<Response> => {
      const file = files.get(new URL(url).pathname);
      const headers = { 'content-type': 'text/html', etag: '"one"' };
      return Promise.resolve(
        file == null ? new Response(null, { status: 404 }) : new Response(file, { headers }),
      );
    },
  };
}
